# Arsip perawatan, 28 Desember 2026

[inventaris-awal.json](inventaris-awal.json) mencatat 18 modul di luar graf impor sebelum perawatan. Sebanyak 17 modul tanpa perubahan lokal disimpan di bawah `src/` dalam arsip ini dengan tambahan ekstensi `.txt`. Modul `src/components/Visuals.tsx` di aplikasi sudah berisi perubahan lokal dan tetap di tempat semula.

[projectsData.txt](projectsData.txt) berisi dua daftar lama dari `src/constants.tsx` dalam urutan Inggris lalu Indonesia. Tidak ada pemakai di graf aktif. Empat alamat gambar unik dari daftar ini tidak tersedia. Proyek yang tampil tetap menggunakan data dari CMS.

## Cara memulihkan

1. Cocokkan jalur lama di inventaris. Periksa apakah ada berkas baru di tujuan dan bandingkan dulu bila ada.
2. Salin modul dari pohon arsip ke lokasi yang sama di aplikasi, hilangkan akhiran `.txt` dan pulihkan impor yang diperlukan. Modul switch dan tabs lama memakai paket Radix masing-masing yang kini sudah dilepas.
3. Jika memakai kembali daftar lama, pulihkan juga properti `projectsData` di tipe terjemahan dan sediakan URL media yang valid.
4. Jalankan `node scripts/maintenance-inventory.mjs`, `npm run lint`, `npm test` dan `npm run build` dari akar aplikasi.

Graf dihasilkan dari impor statis, impor dinamis literal, ekspor ulang dan impor tipe. Skrip memulai penelusuran dari entri aplikasi, skrip, konfigurasi dan API. Pemeriksaan media literal mengabaikan data sintetis di folder tes. Arsip dikecualikan dari pemindaian Tailwind dan berada di luar `public`.
