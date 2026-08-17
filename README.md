# Sistem Manajemen Perpustakaan — REST API

REST API produksi-ready untuk studi kasus **Sistem Manajemen Perpustakaan**, dibangun dengan [NestJS](https://nestjs.com), [Prisma](https://www.prisma.io) + PostgreSQL, autentikasi JWT, dan otorisasi berbasis role.

## Fitur

- Struktur data relasional: `User`, `Kategori`, `Buku`, `Peminjaman` — mencakup relasi one-to-many (`Kategori` → `Buku`) dan many-to-many (`User` ↔ `Buku` lewat tabel `Peminjaman`).
- Autentikasi register/login dengan JWT, password di-hash dengan bcrypt.
- Otorisasi berbasis role: `admin` dan `anggota`.
- Validasi DTO ketat (`whitelist`, `forbidNonWhitelisted`, `transform`) di seluruh endpoint.
- Error handling konsisten lewat global exception filter.
- Konfigurasi (`JWT_SECRET`, `DATABASE_URL`) lewat `.env` + `ConfigService`, tanpa hardcode.

## Entitas & Relasi

| Model        | Field Penting                                              | Relasi                                   |
| ------------ | ------------------------------------------------------------ | ----------------------------------------- |
| `User`       | email, password (hash), role (`admin`/`anggota`)             | 1 User → banyak Peminjaman                |
| `Buku`       | judul, penulis, stok, kategoriId                              | Banyak Buku → 1 Kategori                  |
| `Kategori`   | nama                                                          | 1 Kategori → banyak Buku                  |
| `Peminjaman` | userId, bukuId, tanggalPinjam, tanggalKembali, status          | Many-to-many antara User & Buku (lewat tabel ini) |

`status` peminjaman adalah enum: `DIPINJAM` | `DIKEMBALIKAN`.

## Setup

```bash
npm install
cp .env.example .env   # lalu isi DATABASE_URL dan JWT_SECRET
npx prisma migrate deploy
npm run start:dev
```

`.env` yang dibutuhkan:

```
DATABASE_URL="postgresql://user:password@localhost:5432/perpustakaan_db"
JWT_SECRET="rahasia-jwt"
PORT=3000
```

## Format Response Error

Semua error (validasi, autentikasi, otorisasi, not found, dll) melewati global exception filter dan punya bentuk konsisten:

```json
{
  "success": false,
  "statusCode": 400,
  "path": "/buku",
  "message": ["stok must not be less than 0"],
  "timestamp": "2026-08-13T10:00:00.000Z"
}
```

## Autentikasi

Semua endpoint di bawah `Header wajib` memerlukan header:

```
Authorization: Bearer <access_token>
```

Token didapat dari `POST /auth/login`.

---

## Endpoints

### Auth

| Method | Path             | Akses  | Deskripsi                          |
| ------ | ---------------- | ------ | ----------------------------------- |
| POST   | `/auth/register` | Publik | Registrasi user baru                |
| POST   | `/auth/login`    | Publik | Login, mengembalikan JWT            |
| GET    | `/auth/profile`  | Login  | Melihat profil user yang sedang login |

**POST /auth/register**

Request:
```json
{ "email": "admin@perpus.com", "password": "rahasia123", "role": "admin" }
```
`role` opsional, hanya menerima `"admin"` atau `"anggota"` (default `"anggota"`).

Response `201`:
```json
{ "message": "Register berhasil", "userId": 1, "role": "admin" }
```

**POST /auth/login**

Request:
```json
{ "email": "admin@perpus.com", "password": "rahasia123" }
```

Response `201`:
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

**GET /auth/profile** (header `Authorization` wajib)

Response `200`:
```json
{ "id": 1, "email": "admin@perpus.com", "role": "admin" }
```

---

### Kategori

| Method | Path             | Akses           | Deskripsi              |
| ------ | ---------------- | --------------- | ----------------------- |
| GET    | `/kategori`      | Admin & Anggota | Daftar semua kategori   |
| GET    | `/kategori/:id`  | Admin & Anggota | Detail satu kategori    |
| POST   | `/kategori`      | Admin           | Buat kategori baru      |
| PUT    | `/kategori/:id`  | Admin           | Ubah kategori           |
| DELETE | `/kategori/:id`  | Admin           | Hapus kategori          |

**POST /kategori**

Request:
```json
{ "nama": "Fiksi" }
```

Response `201`:
```json
{ "id": 1, "nama": "Fiksi" }
```

---

### Buku — lihat oleh semua yang login, ubah hanya admin

| Method | Path          | Akses           | Deskripsi                              |
| ------ | ------------- | --------------- | ---------------------------------------- |
| GET    | `/buku`       | Admin & Anggota | Daftar semua buku, boleh filter `?kategoriId=` |
| GET    | `/buku/:id`   | Admin & Anggota | Detail satu buku                         |
| POST   | `/buku`       | Admin           | Tambah buku baru                         |
| PUT    | `/buku/:id`   | Admin           | Ubah data buku                           |
| DELETE | `/buku/:id`   | Admin           | Hapus buku                               |

**POST /buku**

Request:
```json
{ "judul": "Laskar Pelangi", "penulis": "Andrea Hirata", "stok": 5, "kategoriId": 1 }
```

Response `201`:
```json
{
  "id": 1,
  "judul": "Laskar Pelangi",
  "penulis": "Andrea Hirata",
  "stok": 5,
  "kategoriId": 1,
  "kategori": { "id": 1, "nama": "Fiksi" }
}
```

**Validasi**: `judul`/`penulis` wajib diisi, `stok` integer ≥ 0, `kategoriId` harus merujuk kategori yang ada (kalau tidak: `404 Kategori dengan id X tidak ditemukan`).

---

### Peminjaman

| Method | Path                       | Akses           | Deskripsi                                                   |
| ------ | -------------------------- | --------------- | -------------------------------------------------------------- |
| GET    | `/peminjaman`               | Admin           | Melihat seluruh data peminjaman semua user                     |
| GET    | `/peminjaman/saya`          | Anggota         | Melihat riwayat peminjaman milik sendiri                        |
| POST   | `/peminjaman`               | Anggota         | Meminjam buku (mengurangi stok 1)                              |
| PUT    | `/peminjaman/:id/kembalikan`| Admin & Anggota | Mengembalikan buku (menambah stok 1). Anggota hanya bisa mengembalikan miliknya sendiri |

**POST /peminjaman** (anggota)

Request:
```json
{ "bukuId": 1 }
```

Response `201`:
```json
{
  "id": 1,
  "tanggalPinjam": "2026-08-13T10:00:00.000Z",
  "tanggalKembali": null,
  "status": "DIPINJAM",
  "userId": 2,
  "bukuId": 1,
  "buku": { "id": 1, "judul": "Laskar Pelangi", "penulis": "Andrea Hirata", "stok": 4, "kategoriId": 1 }
}
```

Jika stok buku 0, request ditolak:

Response `400`:
```json
{
  "success": false,
  "statusCode": 400,
  "path": "/peminjaman",
  "message": "Stok buku \"Laskar Pelangi\" habis, tidak dapat dipinjam",
  "timestamp": "2026-08-13T10:00:00.000Z"
}
```

**GET /peminjaman** (admin) — mengembalikan seluruh data peminjaman semua user.

**GET /peminjaman/saya** (anggota) — mengembalikan hanya peminjaman milik user yang login.

**PUT /peminjaman/:id/kembalikan**

Response `200`:
```json
{
  "id": 1,
  "tanggalPinjam": "2026-08-13T10:00:00.000Z",
  "tanggalKembali": "2026-08-14T08:00:00.000Z",
  "status": "DIKEMBALIKAN",
  "userId": 2,
  "bukuId": 1,
  "buku": { "id": 1, "judul": "Laskar Pelangi", "penulis": "Andrea Hirata", "stok": 5, "kategoriId": 1 }
}
```

---

## Ringkasan Otorisasi

| Role      | Buku            | Kategori | Peminjaman                                  |
| --------- | ---------------- | -------- | --------------------------------------------- |
| `admin`   | full CRUD        | full CRUD | `GET /peminjaman` — melihat semua data      |
| `anggota` | hanya lihat (GET) | hanya lihat (GET) | meminjam buku & `GET /peminjaman/saya` — riwayat sendiri |

## Struktur Proyek

```
src/
  auth/          # register, login, JWT strategy
  kategori/      # lihat kategori (semua), CRUD kategori (admin)
  buku/          # lihat buku (semua), CRUD buku (admin)
  peminjaman/    # pinjam & kembalikan buku, riwayat
  common/
    database/    # PrismaService
    filters/     # AllExceptionsFilter (global error handling)
    guard/       # RolesGuard + @Roles decorator
prisma/
  schema.prisma
  migrations/
```

## Koleksi Postman

Tersedia di [`postman_collection.json`](./postman_collection.json) — import ke Postman, lalu isi collection variable `token` (hasil `access_token` dari Login) untuk mencoba endpoint yang butuh autentikasi. Semua request memakai `http://localhost:3000` secara langsung, sesuaikan port jika berbeda.
