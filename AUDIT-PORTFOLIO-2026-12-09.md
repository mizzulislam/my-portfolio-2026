# Audit portfolio dan CMS

9 Desember 2026 · Landing page, subhalaman publik, dan portal CMS setelah login

Temuan mencakup pemeriksaan kode dan SQL repositori, build lokal, dan pengujian browser dengan koneksi Supabase aplikasi.

## Ringkasan prioritas

| Urutan | Area | Pekerjaan | Kriteria selesai |
| --- | --- | --- | --- |
| P0 | Izin admin dan konten publik | Terapkan pembatasan role admin di API, RLS, dan Storage. Amankan semua jalur render HTML dari CMS. | Pengunjung hanya punya akses yang memang publik. Akun nonadmin tidak bisa membaca inbox, mengubah konten, atau mengirim balasan. Preview dan halaman publik menampilkan rich text yang aman. |
| P0 | Dependensi | Tinjau rantai paket kritis dan patch dependensi langsung secara bertahap. | Audit ulang terhadap lockfile dan jalankan regresi editor, router, validasi, dan pengiriman email. |
| P1 | Skills dan draft CMS | Sesuaikan query dengan skema dan lindungi perubahan Site & Hero saat pindah menu. | Soft Skills dan Hard Skills terbaca. Draft dipertahankan atau pengguna diminta konfirmasi sebelum membuangnya. |
| P1 | Status dan backup CMS | Perbaiki indikator kegagalan database dan penanganan hasil ekspor sebagian. | Status mengikuti hasil query. Backup menunjukkan tabel dan jumlah baris yang berhasil disertakan. |
| P1 | Loading awal | Pisahkan bundel situs publik, login, CMS, dan editor. Tunda media besar di luar viewport. | Manifest menunjukkan chunk terpisah. Permintaan awal landing tidak memuat editor CMS. Ukur ulang LCP, CLS, dan respons interaksi dengan profil browser yang sama. |
| P1 | Modal dan mobile | Satukan pengelolaan fokus dan scroll. Perbaiki kanvas editor proyek dan kontrol CMS pada layar sempit. | Klik, sentuh, Tab, Escape, dan klik backdrop bekerja sesuai dialog. Scroll kembali ke posisi sebelumnya. Layout desktop tetap cocok dengan screenshot acuan. |
| P2 | Struktur kode dan CMS | Pisahkan berdasarkan fitur dan alur yang punya alasan berubah sendiri. | Posisi aset, isi modal, formulir CMS, dan akses data setiap fitur punya lokasi yang mudah ditemukan. |

## Keamanan dan integritas data

1. **P0 · Otorisasi admin.** [api/_security.ts:77](api/_security.ts#L77) memeriksa validitas token melalui Supabase, lalu mengembalikan pengguna tanpa memeriksa role admin. [api/reply.ts:20](api/reply.ts#L20) mempercayai hasil tersebut. [Admin.tsx:35](src/components/Admin.tsx#L35) juga menggunakan keberadaan sesi untuk membuka CMS. [security_hardening.sql:58](supabase/security_hardening.sql#L58) dan [migrasi site_settings:59](supabase/migrations/20261205_site_settings_landing_content.sql#L59) memberi izin luas kepada role `authenticated`. Dampak produksi bergantung pada aturan yang sudah diterapkan dan ketersediaan akun nonadmin. Terapkan sumber role yang dikelola server, pakai di API dan kebijakan RLS, lalu tinjau izin bucket secara eksplisit. Audit ini membaca kode dan SQL repositori.
2. **P0 · HTML tersimpan.** [ProjectDetail.tsx:158](src/components/ProjectDetail.tsx#L158) memiliki beberapa jalur `dangerouslySetInnerHTML`. [ProjectDetailManager.tsx:1209](src/components/admin/managers/ProjectDetailManager.tsx#L1209) juga merender HTML langsung di preview. Tidak ditemukan sanitasi yang melindungi jalur tersebut pada pemeriksaan kode. Terapkan satu kebijakan sanitasi HTML dan URL yang mencakup data lama, editor, dan preview. Uji paragraf, tabel, gambar, dan link yang sudah dipakai agar desain proyek tetap utuh.
3. **P1 · Kontak dan balasan.** [Contact.tsx:137](src/components/sections/Contact.tsx#L137) menulis langsung ke Supabase. [api/contact.ts:7](api/contact.ts#L7) adalah jalur SMTP tersendiri, sementara [server.ts:17](server.ts#L17) memiliki implementasi development yang terpisah. Verifikasi alur simpan dan notifikasi yang diinginkan, lalu satukan validasi, pembatasan frekuensi server-side, dan penanganan kirim ulang. Saat audit tidak ada email yang dikirim.
4. **P1 · Konfigurasi dan jejak perubahan.** [vite.config.ts:11](vite.config.ts#L11) mendefinisikan variabel Gemini untuk substitusi klien. Pencarian pada source tidak menemukan pemakaiannya di `src`. Hapus definisi jika tidak diperlukan dan jaga kunci privat di server. [vercel.json](vercel.json) hanya mendefinisikan build dan rewrite di repositori. Periksa header deployment; siapkan CSP dengan sumber aset aktual secara bertahap. [auditLogger.ts:23](src/lib/auditLogger.ts#L23) menyimpan log di browser. Untuk audit CMS lintas perangkat, catat mutasi penting dan identitas pelakunya di backend.
5. **P0 · Advisori npm.** `npm audit --omit=dev` melaporkan **48 paket yang diberi status** dengan 1 kritis, 40 tinggi, 5 sedang, dan 2 rendah. Paket kritis yang tercatat adalah `proxy-addr` transitif. Dependensi langsung berstatus tinggi mencakup sejumlah paket TipTap, React Router DOM, Nodemailer, Zod, dan Vite. Cari paket induk yang membawa `proxy-addr`, verifikasi jalur runtime, lalu uji upgrade di cabang tersendiri. Angka audit mencakup efek transitif dan metadata registry. Audit ini tidak membuktikan bahwa seluruh advisori dapat dijangkau di deployment.

## Keandalan CMS

| Prioritas | Temuan | Perbaikan dan cara verifikasi |
| --- | --- | --- |
| P1 | **Menu Skills gagal memuat Soft Skills dan Hard Skills.** Kedua permintaan mengembalikan HTTP 400 pada ketiga ukuran. Pemeriksaan lanjutan mengonfirmasi PostgreSQL `42703` untuk `soft_skills.level` dan `hard_skills.level`. Toast gagal masih tampil ketika pindah ke Site & Hero. [skills.ts:5](src/lib/api/skills.ts#L5) | Cocokkan kolom yang diminta dengan skema dan kebutuhan dua daftar. Tampilkan status gagal dan tombol coba lagi pada panel yang terdampak. Verifikasi kedua daftar merespons 200 dan data yang sudah ada terbaca. |
| P1 | **Draft Site & Hero hilang saat pindah menu.** Saya mengubah satu field hanya di browser, membuka Overview, lalu kembali. Nilai draft hilang. Menu disimpan dalam state lokal dan pergantian menu melepas form. [Admin.tsx:24](src/components/Admin.tsx#L24) · [SiteSettingsManager.tsx:384](src/components/admin/managers/SiteSettingsManager.tsx#L384) | Tambahkan indikator perubahan belum tersimpan dan konfirmasi untuk keluar dari form, atau pertahankan draft sementara. Untuk ID Card, bedakan upload file berhasil dari perubahan pengaturan sudah tersimpan dan tampilkan preview dengan rasio kartu. [AdminSharedUI.tsx:315](src/components/admin/AdminSharedUI.tsx#L315) · [SiteSettingsManager.tsx:754](src/components/admin/managers/SiteSettingsManager.tsx#L754) |
| P1 | **Indikator database dan ekspor bisa melaporkan keberhasilan yang keliru menurut kode.** Badge header mengukur waktu tanpa memeriksa `error` dari Supabase. Dua jalur ekspor mengisi array kosong saat hasil tabel tidak tersedia, memakai batas jumlah baris tetap, dan menyertakan inbox. Audit ini memeriksa implementasinya tanpa memicu ekspor. [AdminLayout.tsx:88](src/components/admin/AdminLayout.tsx#L88) · [SystemManager.tsx:92](src/components/admin/managers/SystemManager.tsx#L92) · [OverviewManager.tsx:134](src/components/admin/managers/OverviewManager.tsx#L134) | Bagikan logika status database dengan halaman System & Health. Beri status untuk hasil sebagian, sertakan jumlah baris, tangani pagination untuk ekspor penuh, dan pisahkan opsi ekspor inbox. Verifikasi di lingkungan uji dengan satu query gagal. |

## Performa

- **Bundel.** Build Vite memproses 2.373 modul dan manifest berisi satu entry dengan JS **1.846,94 kB** atau **535,99 kB gzip**. CSS **202,44 kB** atau **27,76 kB gzip**. Chrome mencatat transfer awal CMS sekitar **536,8 kB JS** dan **28,1 kB CSS** dari server preview. [App.tsx:8](src/App.tsx#L8) mengimpor CMS, login, dan halaman detail secara langsung. [Admin.tsx:7](src/components/Admin.tsx#L7) juga mengimpor seluruh manager langsung. Pecah per route terlebih dahulu, lalu lazy-load editor dan manager besar dari portal CMS. Pasang fallback lokal pada batas route agar perpindahan tidak mengubah tata letak sekelilingnya.
- **Aset.** Folder `public` berukuran **86,13 MiB** di disk. Aset besar yang layak diukur adalah audio Perunggu **11,47 MiB**, video mode **6,72 MiB**, transisi album **3,03 MiB**, peta **2,55 MiB**, dan sampul vinil **2,51 MiB**. [ModeVideoShowcase.tsx:252](src/components/sections/ModeVideoShowcase.tsx#L252) menggunakan autoplay dan preload otomatis. Prioritaskan poster hero yang ringan, ukuran aset berdasarkan viewport, serta preload media interaktif saat mendekati viewport atau ketika pengguna menunjukkan niat. Pertahankan kanvas, alpha, dan anchor gambar saat membuat varian resolusi.
- **Query.** [OverviewManager.tsx:89](src/components/admin/managers/OverviewManager.tsx#L89) sudah memakai `HEAD` untuk KPI dan membatasi daftar pesan terbaru. `select("*")` di [OverviewManager.tsx:139](src/components/admin/managers/OverviewManager.tsx#L139) hanya berjalan saat ekspor backup. Pada kunjungan ulang di viewport 820 px, delapan HEAD dan satu GET dijalankan ulang dan semuanya merespons 200. Cache hasil selama sesi dengan invalidasi setelah perubahan, lalu ukur apakah penggabungan metrik diperlukan. [siteSettings.ts:42](src/lib/api/siteSettings.ts#L42) sengaja memakai `select("*")` agar kompatibel sebelum migrasi diterapkan. Pisahkan kontrak data publik dan editor setelah migrasi siap.
- **Baseline berikutnya.** Ambil tiga navigasi cold-cache mobile dan desktop untuk landing, About, dan detail proyek berisi data. Ukur LCP dan CLS saat load, serta latensi saat membuka modal atau berpindah level pendidikan. Data ukuran build dan aset di atas terukur. Core Web Vitals produksi belum diukur.

## UI dan UX

### Situs publik

| Area | Temuan dan usulan |
| --- | --- |
| Landing dan navigasi | Pada screenshot 390 px, video memenuhi bagian layar awal dan panel tepi tetap tampil. Pastikan nama dan petunjuk navigasi tetap bisa ditemukan ketika video lambat, pengguna mengaktifkan reduced motion, atau layar pendek. Pertahankan komposisi desktop. |
| Pendidikan | Heading dan tab perlu pembungkus stabil. Gunakan satu baris pada ruang cukup, dan baris terpisah dengan scroll lokal pada lebar kecil. Pertahankan navigasi berikutnya yang terkunci selama laci terbuka. Konsolidasikan dua mekanisme lock di [EducationDeskShowcase.tsx:180](src/components/sections/EducationDeskShowcase.tsx#L180). |
| Meja kerja | Pertahankan koordinat prop pada bidang ilustrasi. Untuk modal 21:4, gunakan layout lebar di desktop dan susun pencarian, filter, daftar, serta detail secara vertikal di ponsel. Periksa target stiker dan lanyard pada 390 px. Gunakan tooltip yang juga muncul pada fokus dan label aksesibel yang sama dengan teksnya. [WorkExperienceDeskShowcase.tsx:485](src/components/sections/WorkExperienceDeskShowcase.tsx#L485) |
| Modal profil, sticky notes, dan sertifikat | Radix sudah dipakai untuk kartu profil dan sticky notes. Jadikan itu acuan pengelolaan fokus, Escape, dan pengembalian fokus. Work desk dan album memiliki implementasi portal/scroll tersendiri. Pertahankan casing, animasi masuk kartu dari kiri, tooltip khas setiap aset, dan pilihan tutup via backdrop. [WorkIdCard.tsx:37](src/components/sections/WorkIdCard.tsx#L37) · [StickyNotesGameDialog.tsx:117](src/components/sections/StickyNotesGameDialog.tsx#L117) · [CertificateAlbumModal.tsx:130](src/components/sections/CertificateAlbumModal.tsx#L130) |
| About | Pada 390 px, judul timeline bertumpuk dengan foto. Sisakan area tengah yang cukup kontras, pindahkan foto terdekat dari teks pada lebar sempit, dan pertahankan susunannya pada desktop. Validasi angka `0+` yang muncul di profil ringkas agar keadaan data belum tersedia tidak tampak seperti angka pencapaian. [AboutDetailPage.tsx:403](src/components/AboutDetailPage.tsx#L403) |
| Detail proyek | Bedakan proyek tidak ditemukan dari gangguan jaringan dengan pesan dan tindakan yang sesuai. [ProjectDetail.tsx:145](src/components/ProjectDetail.tsx#L145) membentuk kelas jumlah kolom Tailwind secara dinamis. Build hanya memperlihatkan selector responsif 2 dan 3 pada rentang yang diperiksa. Gunakan mapping kelas literal sesuai opsi editor, lalu verifikasi bahwa preview dan hasil publik cocok. |
| Login | Login dan penolakan akses tampil konsisten di tiga ukuran. Samakan diksi dan bahasa dengan portal. |
| Proyek, keahlian, sertifikasi, kontak | Audit lanjut tiap section dengan keyboard dan tampilan 320–390 px. Pertahankan desain folder dan rak. Tambahkan state kosong dan gagal yang konsisten, serta chunk mandiri untuk dialog yang jarang dipakai. Cek kontras teks di atas gambar pada terang dan gelap serta link fokus masuk dan keluar carousel. |

- Pada 390 px, kotak tombol kelompok stiker terukur sekitar **67 × 32 CSS px**. Pertimbangkan menambah area sentuh di bidang partisi tanpa membesarkan gambar atau menumpuk target lainnya. Klik dalam kondisi lokal tidak membuka dialog secara konsisten. Handler di [WorkExperienceDeskShowcase.tsx:492](src/components/sections/WorkExperienceDeskShowcase.tsx#L492) hanya membuka modal saat entri organisasi pertama tersedia. Bedakan state mengambil data, kosong, dan gagal agar tombol tidak terlihat aktif tanpa hasil.
- Pemeriksaan kode pada [WorkExperienceDeskShowcase.tsx:628](src/components/sections/WorkExperienceDeskShowcase.tsx#L628) menemukan permukaan modal berupa div animasi tanpa semantik dialog. Uji pemerangkapan dan pengembalian fokus setelah pengelolaan modal disatukan. Lock scroll saat membuka modal ID Card belum terverifikasi melalui simulasi klik pada audit ini.

### Portal CMS

| Prioritas | Temuan | Perbaikan dan cara verifikasi |
| --- | --- | --- |
| P1 | **Editor proyek terpotong pada viewport sempit.** Pada viewport 820 px, kontainer utama berukuran 596 px dengan `scrollWidth` 820 px. Pada 390 px, kontainer 390 px memiliki `scrollWidth` 816 px. Kanvas editor memiliki lebar tetap 800 px dan layout induk memakai `overflow-x-clip`. [ProjectDetailManager.tsx:1572](src/components/admin/managers/ProjectDetailManager.tsx#L1572) · [AdminLayout.tsx:379](src/components/admin/AdminLayout.tsx#L379) | Pertahankan ukuran koordinat kanvas. Beri pembungkus scroll atau kontrol zoom khusus kanvas, serta buka panel elemen sebagai drawer pada layar sempit. Pastikan toolbar, inspector, dan semua sisi kanvas dapat dijangkau pada 390 dan 820 px. |
| P1 | **Navigasi ponsel belum mengelola fokus.** Pada 390 px, membuka drawer tidak memindahkan fokus ke sidebar dan konten belakang tetap dapat menerima fokus. Tombol pembuka tidak mengekspos status terbuka. [AdminLayout.tsx:152](src/components/admin/AdminLayout.tsx#L152) | Terapkan fokus awal, Escape, pengembalian fokus, dan `aria-expanded`. Beri nama aksesibel pada tombol sidebar saat diciutkan serta `aria-current` pada menu aktif. Uji dengan Tab dan Shift+Tab. |
| P1 | **Toolbar Certificates melebar keluar dari area kerjanya.** Pada 390 px, lebar kontainernya 356 px dan `scrollWidth` mencapai 478 px. Switcher Skills juga sedikit melebar, dari 356 px menjadi 370 px. [CertificateManager.tsx:1126](src/components/admin/managers/CertificateManager.tsx#L1126) · [SkillManager.tsx:557](src/components/admin/managers/SkillManager.tsx#L557) | Tempatkan pencarian pada baris penuh dan kelompokkan filter serta sort di baris berikut. Untuk Skills, izinkan tombol membungkus atau gunakan scroll lokal yang terlihat. Uji label paling panjang dan mode terang. |
| P2 | **Kontrol Messages terlalu kecil dan sebagian minim pelabelan.** Pengukuran pada 390 px menemukan 11 target dengan salah satu dimensi di bawah 24 px. Pemeriksaan DOM juga menemukan sejumlah kontrol tanpa teks, label ARIA, atau judul. Isi pesan tidak dibuka karena membuka pesan dapat menandainya sudah dibaca. [MessageToolbar.tsx:62](src/components/admin/managers/messagemanager/MessageToolbar.tsx#L62) · [useMessages.ts:42](src/hooks/useMessages.ts#L42) | Prioritaskan label kontrol seleksi dan toolbar, perbesar area klik tanpa mengubah ikon, serta verifikasi nama kontrol dengan pembaca layar. |

## Struktur file dan refactor

Angka di bawah menghitung baris nonkosong dengan PowerShell. Gunakan pengujian perilaku lintas komponen sebelum memindahkan implementasi.

| File | Baris | Potongan yang disarankan |
| --- | ---: | --- |
| [ProjectDetailManager.tsx](src/components/admin/managers/ProjectDetailManager.tsx) | 2.381 | Pisahkan kontrak blok, state dan simpan editor, toolbar, inspector, media, dan renderer preview. Bagikan kontrak dan komponen blok yang benar-benar identik dengan halaman proyek publik. |
| [CertificateManager.tsx](src/components/admin/managers/CertificateManager.tsx) | 1.254 | Pisahkan katalog, operasi urut, formulir, dan unggahan. Pertahankan satu pemetaan kategori ke data publik. |
| [constants.tsx](src/constants.tsx) | 1.206 | Pindahkan konten fallback bilingual sesuai domain. Pakai satu sumber untuk label yang tampil pada beberapa entry point. |
| [EducationDeskShowcase.tsx](src/components/sections/EducationDeskShowcase.tsx) | 1.042 | Pisahkan state jenjang, gesture dan laci, koordinat ilustrasi, serta modal lembar detail. Kelompokkan aturan buka, tutup, dan navigasi di controller laci. |
| [ShelfCertificateGallery.tsx](src/components/sections/ShelfCertificateGallery.tsx) | 1.007 | Pisahkan scene rak, pengelompokan koleksi, dan viewer. Periksa lifecycle video transisi dan reset fokus saat modal tutup. |
| [AboutPhotoManager.tsx](src/components/admin/managers/AboutPhotoManager.tsx) | 935 | Pisahkan koleksi, alur upload, serta form edit metadata. |
| [siteSettings.ts](src/types/siteSettings.ts) | 863 | Pisahkan schema/default dan normalisasi per bagian, lalu ekspor satu API pengaturan untuk konsumennya. |
| [SiteSettingsManager.tsx](src/components/admin/managers/SiteSettingsManager.tsx) | 824 | Pisahkan panel hero, showcase, ID Card dan panel sosial. Satukan urutan perubahan lokal, upload, simpan, dan refresh cache. |
| [WorkExperienceDeskShowcase.tsx](src/components/sections/WorkExperienceDeskShowcase.tsx) | 812 | Pisahkan scene dan koordinat aset, pengendali modal, serta komponen pencarian/filter/detail. Letakkan `left`, `top`, `width`, dan rotasi tiap aset di satu berkas konfigurasi yang mudah disetel. |
| [ProjectDetail.tsx](src/components/ProjectDetail.tsx) | 781 | Pisahkan pemuatan data, shell, dan renderer di modul proyek. Letakkan state loading, not-found, dan error dekat dengan route. |

Struktur tujuan yang bisa diterapkan bertahap

```text
src/
  app/                         routes, layout dan provider
  features/
    work-experience/           scene, posisi aset, dialog dan data pengalaman
    education/                 scene, gesture/laci dan detail jenjang
    projects/                  kontrak blok, renderer dan editor
    certifications/            koleksi, rak, album dan manajemen
    about/                     timeline, foto dan profil
    site-settings/             schema, cache dan editor pengaturan
    contact/                   formulir dan state pengiriman
  components/ui/               primitif yang digunakan lintas fitur
  lib/                         klien infrastruktur bersama
```

Pertahankan entry point dan schema CMS sepanjang refactor pertama. Pindahkan satu fitur per tahap. Tinjau hasil dengan screenshot terang/gelap di 1440, 820, dan 390 px, lalu uji alur simpan dan klik sebelum lanjut. Hindari membuat pembungkus atau helper untuk sekadar menurunkan jumlah baris.

## Verifikasi dan batas cakupan

- TypeScript `--noEmit` dan build produksi lulus. Build dan profil browser ditempatkan di drive D karena drive C penuh.
- Chrome headless menguji render awal `/`, `/about-me`, detail proyek dengan ID tidak tersedia, `/login`, dan `/admin` tanpa sesi pada **1440×900**, **820×1180**, dan **390×844**. Lebar scroll dokumen sama dengan viewport pada kelima rute. Pemeriksaan tersebut mengukur overflow dokumen awal dan tidak mencakup semua panel internal.
- Login melalui formulir CMS berhasil. Sepuluh menu diperiksa di **1440×900**, **820×1180**, dan **390×844**, termasuk Overview, Messages, Projects, Certificates, Education, Experience, Skills, About Photos, Site & Hero, serta System & Health. Editor proyek yang memiliki data dan tab Pendidikan Non-Formal juga dibuka di ketiga ukuran. Pengaturan casing dan desain ID Card tampil bersama aksi simpan. Tidak ada perubahan data CMS, unggahan, pengiriman email, atau unduhan backup selama audit.
- Halaman detail proyek publik dengan data valid, kebijakan Storage dan RLS untuk akun nonadmin, upload, penyimpanan CMS, ekspor backup, pengiriman email, dan Core Web Vitals produksi belum diverifikasi secara end-to-end.
- Skill dipasang di folder proyek `.agents/skills`. Delapan direktori punya `SKILL.md`. `diagnose` dipasang dari revisi upstream terakhir sebelum penghapusan path asal. Kode aplikasi, data CMS, dan deployment tidak diubah.
