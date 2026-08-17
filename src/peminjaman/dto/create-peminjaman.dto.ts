import { IsInt } from 'class-validator';

export class CreatePeminjamanDto {
  @IsInt()
  bukuId!: number;
}
