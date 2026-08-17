import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { KategoriModule } from './kategori/kategori.module';
import { BukuModule } from './buku/buku.module';
import { PeminjamanModule } from './peminjaman/peminjaman.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    KategoriModule,
    BukuModule,
    PeminjamanModule,
  ],
})
export class AppModule {}
