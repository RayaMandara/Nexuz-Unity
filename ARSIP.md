# Arsip Nexuz

## Pengaturan sebelum rilis

- Simpan `ADMIN_PASSWORD` sebagai variabel server.
- Tanggal mulai suasana reuni di beranda adalah 1 Juli 2027 waktu Bali. Untuk menyesuaikan dengan kelulusan, atur `NEXT_PUBLIC_REUNION_DATE` dalam format `YYYY-MM-DD` sebelum build.

## Dua foto terakhir

Buka **Admin → The Last Bell & Arsip**. Pilih **Ganti foto** untuk setiap adegan. Foto maksimal 4 MB dalam format JPG, PNG, atau WebP. Admin menyimpan foto penutup di bucket Supabase `gallery`, di bawah `last-bell/`. Foto tampil hitam putih. **Reset** menghapus pilihan untuk satu adegan dan mengembalikan foto bawaan dari album. Buka ulang The Last Bell setelah menyimpan.

## Menyimpan cadangan

Di tab admin yang sama, pilih **Unduh arsip**. ZIP berisi data tabel JSON, foto, berkas proyek dan game, VN, dan audio The Last Bell. Lagu lain dicatat sebagai tautan. Periksa `laporan.txt` untuk melihat apakah ada berkas yang gagal disalin. Simpan ZIP secara pribadi. Arsip dibuat di browser dan membutuhkan ruang memori yang cukup.
