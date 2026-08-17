import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/common/database/database.service';
import { CreateKategoriDto } from './dto/create-kategori.dto';

@Injectable()
export class KategoriService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.kategori.findMany({
      include: {
        buku: true,
      },
    });
  }

  async findOne(id: number) {
    const kategori = await this.prisma.kategori.findUnique({
      where: { id },
      include: {
        buku: true,
      },
    });
    if (!kategori)
      throw new NotFoundException(`Kategori dengan id ${id} tidak ditemukan`);
    return kategori;
  }

  create(dto: CreateKategoriDto) {
    return this.prisma.kategori.create({ data: dto });
  }

  async update(id: number, dto: CreateKategoriDto) {
    await this.findOne(id);
    return this.prisma.kategori.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.kategori.delete({ where: { id } });
  }
}
