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
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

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

Untuk rilis keamanan database, terapkan `supabase/migrations/20261209000000_portfolio_admin_access.sql`, lalu `supabase/migrations/20261209000100_portfolio_audit_trail.sql` di lingkungan uji. Verifikasi baca publik, akses administrator, penolakan akun biasa, Storage, dan riwayat perubahan CMS. Terapkan urutan yang sama di produksi sebelum merilis perubahan aplikasi.
