import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/common/database/database.service';
import { CreateBukuDto } from './dto/create-buku.dto';

@Injectable()
export class BukuService {
  constructor(private prisma: PrismaService) {}

  findAll(kategoriId?: number) {
    return this.prisma.buku.findMany({
      where: kategoriId ? { kategoriId } : undefined,
      include: {
        kategori: true,
      },
    });
  }

  async findOne(id: number) {
    const buku = await this.prisma.buku.findUnique({
      where: { id },
      include: {
        kategori: true,
      },
    });
    if (!buku)
      throw new NotFoundException(`Buku dengan id ${id} tidak ditemukan`);
    return buku;
  }

  private async ensureKategoriExists(kategoriId: number) {
    const kategori = await this.prisma.kategori.findUnique({
      where: { id: kategoriId },
    });
    if (!kategori)
      throw new NotFoundException(
        `Kategori dengan id ${kategoriId} tidak ditemukan`,
      );
  }

  async create(dto: CreateBukuDto) {
    await this.ensureKategoriExists(dto.kategoriId);
    return this.prisma.buku.create({
      data: dto,
      include: {
        kategori: true,
      },
    });
  }

  async update(id: number, dto: CreateBukuDto) {
    await this.findOne(id);
    await this.ensureKategoriExists(dto.kategoriId);
    return this.prisma.buku.update({
      where: { id },
      data: dto,
      include: {
        kategori: true,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.buku.delete({ where: { id } });
  }
}
