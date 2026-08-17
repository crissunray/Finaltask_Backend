import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/database/database.service';
import { StatusPeminjaman } from '@prisma/client';
import { CreatePeminjamanDto } from './dto/create-peminjaman.dto';

interface RequestUser {
  id: number;
  email: string;
  role: string;
}

@Injectable()
export class PeminjamanService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.peminjaman.findMany({
      include: {
        user: { select: { id: true, email: true } },
        buku: true,
      },
      orderBy: { tanggalPinjam: 'desc' },
    });
  }

  findMine(userId: number) {
    return this.prisma.peminjaman.findMany({
      where: { userId },
      include: {
        buku: true,
      },
      orderBy: { tanggalPinjam: 'desc' },
    });
  }

  async pinjam(user: RequestUser, dto: CreatePeminjamanDto) {
    return this.prisma.$transaction(async (tx) => {
      const buku = await tx.buku.findUnique({ where: { id: dto.bukuId } });
      if (!buku)
        throw new NotFoundException(
          `Buku dengan id ${dto.bukuId} tidak ditemukan`,
        );
      if (buku.stok < 1)
        throw new BadRequestException(
          `Stok buku "${buku.judul}" habis, tidak dapat dipinjam`,
        );

      await tx.buku.update({
        where: { id: buku.id },
        data: { stok: { decrement: 1 } },
      });

      return tx.peminjaman.create({
        data: {
          userId: user.id,
          bukuId: buku.id,
          status: StatusPeminjaman.DIPINJAM,
        },
        include: {
          buku: true,
        },
      });
    });
  }

  async kembalikan(user: RequestUser, id: number) {
    return this.prisma.$transaction(async (tx) => {
      const peminjaman = await tx.peminjaman.findUnique({ where: { id } });
      if (!peminjaman)
        throw new NotFoundException(
          `Peminjaman dengan id ${id} tidak ditemukan`,
        );

      if (user.role !== 'admin' && peminjaman.userId !== user.id) {
        throw new ForbiddenException(
          'Anda tidak berhak mengembalikan peminjaman ini',
        );
      }

      if (peminjaman.status === StatusPeminjaman.DIKEMBALIKAN) {
        throw new BadRequestException('Peminjaman ini sudah dikembalikan');
      }

      await tx.buku.update({
        where: { id: peminjaman.bukuId },
        data: { stok: { increment: 1 } },
      });

      return tx.peminjaman.update({
        where: { id },
        data: {
          status: StatusPeminjaman.DIKEMBALIKAN,
          tanggalKembali: new Date(),
        },
        include: {
          buku: true,
        },
      });
    });
  }
}
