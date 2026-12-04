# Database

PostgreSQL adalah sumber kebenaran data operasional. Perubahan schema harus berupa migration
versioned; jangan mengubah migration yang sudah pernah diterapkan.

## Development lokal

Dari PowerShell di root repository:

```powershell
Copy-Item .env.example .env
```

Ganti password contoh di `.env`, termasuk password pada `DATABASE_URL`, kemudian mulai PostgreSQL:

```powershell
npm run db:up
npm run db:migrate
npm run db:seed
```

`db:seed` memasukkan katalog, faktur, batch, dan stock movement **sintetis** untuk demo lokal.
Nama produk/pemasok berlabel `[SINTETIS]`; akun seed sistem nonaktif hanya menjadi actor pencatatan
fixture dan tidak dapat digunakan untuk login. Seed bersifat idempotent dan menolak berjalan saat
`NODE_ENV=production`. Jangan jalankan seed/migration pada database bersama atau production tanpa
review.

Periksa PostgreSQL dan hentikan container lokal dengan:

```powershell
docker compose --env-file .env -f database/compose.yaml ps
npm run db:down
```

## Migration dan kontrak sementara

- Migration awal membuat `users` dan `audit_logs`.
- Migration `002` menambahkan `categories`, `suppliers`, `medicines`, `goods_receipts`,
  `goods_receipt_items`, `batches`, `sales`, `sale_items`, `idempotency_keys`, `stock_movements`,
  dan `price_history`.
- Migration `002` adalah **kontrak sementara untuk development**. Tim perlu meninjau nama field,
  relasi, aturan invoice, kategori, expiry, dan penerimaan sebelum schema digunakan
  bersama/production.
- Perubahan setelah migration ini diterapkan harus berupa migration berikutnya, bukan edit file
  `002`.
- Repository transaksi menggunakan harga master obat dan batch dengan stok, modal, tanggal expiry,
  serta label sintetis.
- Penjualan memakai transaksi PostgreSQL, FEFO, snapshot harga jual/modal, stock movement, dan
  idempotency key.
- Perubahan harga menyimpan alasan, actor, waktu, harga lama, dan harga baru ke `price_history`.

Akun login tidak dibuat oleh migration atau seed sintetis. Provisioning akun harus menggunakan
mekanisme yang disetujui tim. Contoh data lokal bukan data aktual Apotek Gen Z.
