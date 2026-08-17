import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { BukuService } from './buku.service';
import { CreateBukuDto } from './dto/create-buku.dto';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { Roles } from 'src/common/guard/roles.decorator';

@UseGuards(AuthGuard('jwt'))
@Controller('buku')
export class BukuController {
  constructor(private readonly bukuService: BukuService) {}

  @Get()
  findAll(@Query('kategoriId') kategoriId?: string) {
    return this.bukuService.findAll(kategoriId ? +kategoriId : undefined);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bukuService.findOne(+id);
  }

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Post()
  create(@Body() dto: CreateBukuDto) {
    return this.bukuService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: CreateBukuDto) {
    return this.bukuService.update(+id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bukuService.remove(+id);
  }
}
