import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PeminjamanService } from './peminjaman.service';
import { CreatePeminjamanDto } from './dto/create-peminjaman.dto';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { Roles } from 'src/common/guard/roles.decorator';
import type { AuthenticatedRequest } from 'src/common/auth-request.interface';

@UseGuards(AuthGuard('jwt'))
@Controller('peminjaman')
export class PeminjamanController {
  constructor(private readonly peminjamanService: PeminjamanService) {}

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Get()
  findAll() {
    return this.peminjamanService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles('anggota')
  @Get('saya')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.peminjamanService.findMine(req.user.id);
  }

  @UseGuards(RolesGuard)
  @Roles('anggota')
  @Post()
  pinjam(@Req() req: AuthenticatedRequest, @Body() dto: CreatePeminjamanDto) {
    return this.peminjamanService.pinjam(req.user, dto);
  }

  @Put(':id/kembalikan')
  kembalikan(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.peminjamanService.kembalikan(req.user, +id);
  }
}
