# Urutan migrasi portofolio

## Lingkungan awal

Riwayat lokal dimulai di tengah pengembangan. Gunakan salinan skema lama tanpa data pribadi di lingkungan uji. Dua berkas berawalan `20261205_` memakai nomor lokal yang sama. Pengurutan alfabetis akan menjalankan perubahan About sebelum pembuatan pengaturan. Jangan menjalankan seluruh direktori secara otomatis pada proyek yang sudah ada.

- Sediakan Supabase Auth, role `anon` serta `authenticated`, Storage dengan tabel `storage.objects`, dan admin uji dengan `app_metadata.portfolio_admin = true`. Periksa kebijakan yang sudah ada.
- Skema lama memiliki tabel `projects`, `certifications`, `cert_categories`, `experience`, `skills`, `hard_skills`, `soft_skills`, `about_photos` dan `messages` dengan kunci `id`. Pendidikan disimpan dalam `site_settings.landing_content.education_desk`. Tabel `education` terpisah bersifat opsional.
- [Daftar kolom proyek](../src/lib/api/projectColumns.ts) memisahkan kolom dasar dengan kolom tambahan. Pastikan kolom `order` dan `created_at` tersedia sebelum uji daftar dan detail. Pertahankan tipe asli ID dari basis data.
- Inbox memakai `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, lima kolom teks `name`, `lastname`, `email`, `subject` dan `message`, serta `is_read boolean DEFAULT false` dan `created_at timestamp DEFAULT now()` dalam UTC.

## Urutan untuk basis lama

Nomor versi berikut memetakan riwayat yang tercatat di Supabase atau nomor berkas lokal untuk skrip manual. Periksa katalog terlebih dahulu karena SQL Editor dapat menerapkan perubahan di luar riwayat CLI. Jika sudah terpasang, lewati langkah tersebut. Nama dua berkas lama dipertahankan agar rujukan historis tetap valid.

| Versi | Berkas | Sumber nomor |
| --- | --- | --- |
| 20261205135903 | [Pengaturan dan konten](migrations/20261205_site_settings_landing_content.sql) | Supabase |
| 20261205155923 | [Konten About](migrations/20261205_about_page_content.sql) | Supabase |
| 20261209000000 | [Pembatas akses](migrations/20261209000000_portfolio_admin_access.sql) | Lokal |
| 20261209000100 | [Audit](migrations/20261209000100_portfolio_audit_trail.sql) | Lokal |
| 20261214093232 | [Judul pendek](migrations/20261214000000_projects_short_title.sql) | Supabase |
| 20261222000000 | [Galeri](migrations/20261222000000_projects_gallery_images.sql) | Lokal |
| 20261222000100 | [Pencabutan TRUNCATE](migrations/20261222000100_revoke_public_table_maintenance.sql) | Lokal |
| 20261222224723 | [Kuota kontak dan revisi proyek](migrations/20261222224723_portfolio_contact_and_project_revision.sql) | Supabase |
| 20261228014242 | [Urutan atomik dan pencarian inbox](migrations/20261228014242_portfolio_admin_order_and_inbox.sql) | Supabase |
| 20261230000000 | [Urutan pengalaman per jenis](migrations/20261230000000_portfolio_experience_order.sql) | Supabase |

Sebelum merilis pengurutan pengalaman, terapkan migrasi 20261230000000 pada skema dengan kolom `experience.type` dan `experience.order` (integer). Fungsi `portfolio_reorder_experience` memeriksa seluruh daftar untuk jenis `work` atau `org` dalam satu transaksi.

Untuk Fase 3, jalankan [pemeriksaan metadata](verify_phase3.sql). Kedua fungsi memakai hak pemanggil, memeriksa admin dan memiliki `search_path` kosong. Harapkan `anon_execute = false` dan `authenticated_execute = true`. Pengurutan mengharuskan `id` bertipe UUID dan kolom `order` bertipe integer pada ketiga tabel. Rilis aplikasi setelah kedua fungsi tersedia. Untuk kembali ke aplikasi sebelumnya, pertahankan fungsi tambahan dan hentikan penyuntingan urutan selama pergantian versi.

Cek [inventaris](verify_access.sql) dan pastikan kebijakan permisif yang diperlukan untuk baca publik dan pengiriman pesan sudah ada. Skrip `security_hardening.sql` terpisah memiliki prasyarat tambahan termasuk tabel pendidikan. Jangan menjalankannya otomatis pada basis tanpa tabel tersebut.

## Rilis dan pemulihan

1. Uji dengan `npm run test:access`. Tes ini memakai PostgreSQL dalam memori, skema minimal dan data sintetis. Untuk menguji rute lokal, jalankan `node --test scripts/local-api.test.mjs`.
2. Pasang perubahan skema sebelum aplikasi. Jalankan [verifikasi Fase 2](verify_phase2.sql). Kedua baris harus menunjukkan empat nilai benar. Bandingkan inventaris akses sebelum dan sesudah.
3. Jalankan frontend dan API bersama melalui `npm run dev` atau `npm run preview` setelah build. Sediakan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` untuk keduanya. Tidak diperlukan service key. Uji pengiriman hanya dengan data sintetis di lingkungan uji.
4. Jika rilis aplikasi gagal, kembalikan versi aplikasi terakhir dan pertahankan skema aditif. Form lama tetap melalui pemicu kuota, tetapi tidak membawa ID percobaan ulang. Hentikan publikasi bersamaan dari klien lama karena klien tersebut belum memeriksa revisi. Perbaiki skema melalui migrasi lanjutan setelah diagnosis. Pertahankan data, RLS dan riwayat audit.
5. Bila skema tertinggal, daftar dan detail mengulang pembacaan tanpa kolom opsional yang dilaporkan hilang. Editor menahan publikasi apabila revisi tidak tersedia.
