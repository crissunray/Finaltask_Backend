import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateBukuDto {
  @IsString()
  @IsNotEmpty()
  judul!: string;

  @IsString()
  @IsNotEmpty()
  penulis!: string;

  @IsInt()
  @Min(0)
  stok!: number;

  @IsInt()
  kategoriId!: number;
}
