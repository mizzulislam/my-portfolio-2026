<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/55574ff7-f21c-48df-b5bc-de8a8690c945

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the local `.env`. Only manual email replies require a server-side `RESEND_API_KEY`.
3. Run the app:
   `npm run dev`

## Pemutar musik

Piringan muncul saat lagu mulai diputar. Arahkan kursor ke piringan atau ketuk di layar sentuh untuk membuka kontrol. Jeda menyembunyikan pemutar sampai pengunjung menekan tombol volume di Smart Edge Panel. Garis progres hanya menunjukkan posisi lagu. Tombol sebelumnya dan berikutnya aktif jika ada lebih dari satu lagu di `localTracks`. Lagu lokal `public/assets/portfolio/perunggu-gemilang.mp3` dapat diputar tanpa login dan memakai sampul [Dalam Dinamika oleh Perunggu](https://music.apple.com/us/album/dalam-dinamika/1830230456).

Ikon Spotify menjeda audio lokal dan memuat [pemutar resmi Spotify](https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed). Tombol volume mengontrol Spotify sampai playlist ditutup dengan ×. Bila browser memblokir [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api), situs mencoba sematan biasa tanpa sinkronisasi kontrol. Pengunjung tanpa login dapat mendengarkan cuplikan yang tersedia.

Perubahan isi playlist di Spotify akan ikut tampil saat pemutar dimuat ulang. Untuk mengganti playlist, ubah `playlist.id` dan `playlist.title` di [MusicPlayer.tsx](src/features/music/MusicPlayer.tsx). Ambil ID dari bagian sesudah `/playlist/` hingga sebelum `?` pada tautan publik, lalu build dan deploy ulang situs. Pemutar ini tidak memerlukan kunci API.

## Mengaktifkan akses administrator Supabase

Jika login menampilkan “Izin administrator belum aktif”, buka proyek Supabase yang digunakan aplikasi. Di **Authentication → Users**, salin UUID akun CMS yang sudah diverifikasi. Jalankan kueri berikut di **SQL Editor** proyek tersebut dengan UUID akun tadi.

```sql
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
  || '{"portfolio_admin": true}'::jsonb
WHERE id = 'GANTI_DENGAN_UUID_ADMIN'::uuid
RETURNING id;
```

Pastikan kueri mengembalikan UUID akun tersebut, lalu login kembali agar sesi memakai izin terbaru. Langkah ini mengaktifkan akses masuk CMS.

## Verifikasi hak akses sebelum rilis

Lihat [prasyarat skema dan urutan migrasi](supabase/BASELINE.md) sebelum merilis CMS. Jalankan `npm run test:access` setelah memasang dependensi pengembangan. Tes memakai PostgreSQL dalam memori, tabel sintetis, simulasi Auth dan Storage serta respons tiruan untuk kontak dan balasan. Jalankan `node --test scripts/local-api.test.mjs` untuk menguji rute Vite dan Express dengan layanan tiruan lokal.

Formulir kontak memakai `POST /api/contact` menuju inbox CMS. Percobaan ulang dengan isi sama menggunakan ID yang sama selama formulir masih terbuka. Batas penerimaan adalah tiga pesan per alamat email dalam sepuluh menit dan 30 pesan total per menit. Kontak tidak mengirim email. Balasan manual admin tetap menggunakan Resend jika dikonfigurasi. Untuk menjalankan situs dengan API lokal, gunakan `npm run dev`.

1. Di SQL Editor **staging**, jalankan [inventaris hanya baca](supabase/verify_access.sql). Simpan hasilnya secara privat untuk pembanding. Tinjau ekspresi kebijakan, hak kedua role, fungsi admin dan pemicu audit. Jumlah kebijakan saja belum membuktikan izin efektif.
2. Bila `history_available` bernilai benar, lihat versi dengan `SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;`. Cocokkan dengan [berkas migrasi](supabase/migrations/). Dua berkas memakai awalan `20261205`. Verifikasi `site_settings` beserta kolom `landing_content` dan `about_page_content` secara terpisah. Urutan dependensinya adalah site settings lalu about page. Jangan menjalankan migrasi lama secara massal.
3. Jika pemeriksaan mengonfirmasi ada pembatas yang hilang, siapkan pemulihan dari skema awal dan uji perubahan di staging yang terisolasi. Pastikan tabel dasar dan admin uji tersedia sebelum meninjau [migrasi akses admin](supabase/migrations/20261209000000_portfolio_admin_access.sql), disusul [migrasi audit](supabase/migrations/20261209000100_portfolio_audit_trail.sql), lalu [hardening grant tabel](supabase/migrations/20261222000100_revoke_public_table_maintenance.sql). Hardening terakhir mencabut TRUNCATE dari `anon` dan `authenticated`, melewati tabel opsional yang tidak tersedia, dan aman diulang. Periksa lagi tabel yang baru dibuat setelah migrasi.
4. [Skrip pelengkap](supabase/security_hardening.sql) hanya diperlukan bila aturan baca publik atau pengiriman pesan belum ada. Tinjau semua tabel yang akan dibuka untuk baca publik sebelum menjalankannya. Skrip mempertahankan kebijakan lama, menolak jika pembatas wajib belum lengkap, dan tidak memberi hak admin. Jika izin sudah sesuai, lewati perubahan DB.
5. Uji baca publik, pengiriman pesan valid, penolakan mutasi oleh akun biasa, pengelolaan oleh admin dan pencabutan admin dalam sesi yang sama. Gunakan data sintetis dan [Storage API](https://supabase.com/docs/guides/storage/schema/design) untuk objek uji. Cocokkan aktor dan operasi di audit. Hentikan rilis jika hasilnya menyimpang.

Untuk simulasi, ganti `COMMIT` terakhir pada salinan skrip pelengkap dengan `ROLLBACK`. Sesudah penerapan, bandingkan inventaris sebelum dan sesudah. Untuk membatalkan skrip tersebut dalam transaksi baru, hapus **hanya** kebijakan yang terbukti ditambahkan olehnya, yaitu `"Portfolio public read"` pada tabel terkait dan/atau `"Portfolio contact submission"` di `public.messages`. Cocokkan lagi dengan inventaris awal. Pertahankan seluruh pembatas admin dan audit.
