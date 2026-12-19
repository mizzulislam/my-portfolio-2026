# Rencana pemolesan UI/UX Keahlian

**Rekomendasi utama**

Susun Keahlian seperti halaman berisi tiga kelompok yang bisa dibaca sekaligus. Dahulukan **Keahlian teknis**, lanjutkan dengan **Ketelitian & kolaborasi**, lalu **Perangkat kerja**. Setiap kelompok memasangkan satu contoh dari pengalaman Izzul dengan daftar kemampuan atau alat. Garis tipis, nomor 01–03, dan tipografi mengambil pola dari Cara Saya Bekerja dan Arsip Proyek.

[Buka pratinjau interaktif](PRATINJAU-KEAHLIAN.html) · [Baca audit 12 video](RENCANA-POLES-PORTOFOLIO-SECTION-5-FOOTER.md#1-audit-12-video) · [Lihat komponen saat ini](src/components/sections/Skills.tsx)

Pratinjau dapat dibuka langsung dari folder proyek. Gunakan tombol bahasa, tema, dan ulangi animasi di atas. Bilah tersebut khusus pratinjau. Tautan **Lihat sertifikasi** memperagakan perpindahan fokus ke awal bagian berikutnya. Prototipe menggunakan data bawaan dan logo lokal, sementara aplikasi React, CMS, dan halaman Sertifikasi tetap seperti semula.

## 1. Masalah yang paling terasa

Pada ponsel, pengunjung membaca pembuka, dua angka, dan hampir seluruh kelompok Soft Skills sebelum menemukan Pembukuan. Pilihan Mode FAT di Hero dan riwayat kerja sudah memperkenalkan fokus Izzul pada akuntansi dan pajak. Saya akan mempercepat akses ke informasi yang menjelaskan posisi profesional itu.

| Lebar | Judul kelompok pertama, kini → usulan | Awal item “Pembukuan”, kini → usulan | Tinggi Keahlian, kini → usulan |
| --- | ---: | ---: | ---: |
| 320 px | 702 → 262 px | 1.166 → 378 px | 2.238 → 1.789 px |
| 390 px | 649 → 269 px | 1.097 → 362 px | 1.990 → 1.736 px |
| 1.440 px | 498 → 211 px | 552 → 211 px | 1.105 → 935 px |

**Cara membaca hasil.** Saya mengukur jarak vertikal dari tepi atas `#skills` di Chrome lokal dengan bahasa Indonesia, tema gelap, font sistem pengganti, dan ukuran teks bawaan. Aplikasi dijalankan dengan respons data kosong untuk memicu [data cadangan](src/constants.tsx#L709). HTML memakai isi yang sama, yakni 10 keahlian teknis, 8 nonteknis, dan 11 alat. Posisi item diambil dari awal kotak teks atau baris daftar dan dibulatkan. Perbedaan beberapa piksel bisa muncul dari padding. Isi CMS aktif dapat berbeda. Waktu baca pengguna belum diukur.

Pada 390 × 844 px, **Pembukuan naik sekitar 735 px** dan terlihat dalam layar pertama. Ada kompromi di desktop. Tiga kolom lama menempatkan alat sejajar dengan dua kelompok lain. Dalam rancangan baru, alat berada setelah dua daftar sehingga sebagian logo bisa berada di bawah lipatan layar laptop. Saya memilih urutan ini karena contoh pekerjaan dan kemampuan teknis lebih dahulu menjelaskan kegunaan alat.

| Temuan pada versi saat ini | Keputusan untuk Keahlian |
| --- | --- |
| [SectionHeader](src/components/ui/SectionHeader.tsx) memusatkan judul, ikon CPU, dan garis biru tebal. Pembungkus hanya memakai `px-6` di semua lebar. | Pakai label kiri atas dan garis pendek khas detail Proyek. Ganti pemakaian header hanya di Keahlian agar Sertifikasi dan Kontak tidak ikut berubah. |
| Panel “Balance Sheet Dock” menyebut “LEDGER BALANCED”, menjumlahkan keahlian teknis dan alat sebagai debit, lalu menganggap semua soft skill sebagai kredit kreatif. Data contoh menghasilkan 21 dan 08. | Lepas panel, status, serta hitungan dekoratif dari tampilan. Pertahankan identitas buku besar melalui garis, dua kolom sejajar, dan angka tabular. Hindari skor kemampuan yang tidak punya dasar data. |
| Judul kartu dan kontrol pemindai masih berbahasa Inggris saat halaman Indonesia. Bentuk pil dan beberapa animasi hover memberi kesan item bisa ditekan. | Sediakan teks ID/EN untuk seluruh bagian. Render informasi statis sebagai daftar. Hanya tautan yang punya gaya tindakan dan menerima fokus. |
| [SkillLogoBox](src/components/ui/SkillLogoBox.tsx) memakai putaran 180°, `whitespace-nowrap`, dan kelas visibilitas yang berbeda antara tema. Pada 390 px, “Zahir Accounting” berdempetan dengan “Core Tax”. | Tampilkan logo dan nama sejak awal di kedua tema. Nama boleh membungkus. Hapus gulir dalam panel setinggi 340 px sehingga halaman tetap bisa digulir dari atas logo. |
| [TechnicalCarousel](src/components/ui/TechnicalCarousel.tsx) sebenarnya grid empat kolom. Pusat item sudah diukur ulang saat resize, tetapi pemindai memilih berdasarkan X saja. [Skills](src/components/sections/Skills.tsx#L94) masih membaca geometri section setiap frame pointer aktif. | Keluarkan tombol roket dan UFO dari versi utama. Manfaat membuka logo sudah terpenuhi saat logo selalu terlihat. Jangan hapus berkas bersama sebelum memeriksa pemakai lain. |

## 2. Kesinambungan dari Hero hingga Section 6

[HomePage](src/app/HomePage.tsx) menjadi acuan urutan aktual. Pendidikan dan Pengalaman berbagi panggung geser. [PixelTransition](src/components/ui/PixelTransition.tsx#L374) menghubungkan Cara Saya Bekerja dengan Arsip Proyek. Sketsa urutan dan beberapa nama berkas dalam rencana lama sudah berubah.

- **Mode FAT** mengalir dari Arsip Proyek → pita topik → Keahlian → Sertifikasi.
- **Mode Seni** mengalir dari Arsip Proyek → Avatar Orbit → Hobby Map → pita topik → Keahlian → Sertifikasi.

Keduanya memakai data Keahlian yang sama. Pertahankan urutan dan contoh yang bisa ditelusuri. Saat mode Seni aktif, tetap tampilkan kemampuan profesional tanpa mengubah daftar nonteknis menjadi daftar keterampilan seni. Jika nanti ada data kreatif yang terpisah, kurasi contoh berdasarkan kategori yang benar-benar tersedia.

| Acuan yang diperiksa | Pola yang diambil | Penerapan di Keahlian |
| --- | --- | --- |
| [1 · Hero](src/components/sections/Hero.tsx) | Judul dominan dengan `font-display`, huruf rapat, kontras kuat, dan tindakan ringkas | Satu kalimat utama. Ukurannya lebih kecil dari judul Portofolio di Hero. Tidak perlu menambah sakelar mode kedua. |
| [2 · Tentang](src/components/sections/ModeVideoShowcase.tsx) dan [halaman /about-me](src/components/AboutDetailPage.tsx#L513) | Label kiri atas, bab bernomor, profil editorial 4/8, dan bidang solid | Ambil proporsi profil untuk tiap kelompok. Judul dan konteks tetap berdampingan dengan daftar. Biarkan cerita bergambar dan navigasi bab berada di halaman Tentang. |
| [3 · Pendidikan](src/components/sections/EducationDeskShowcase.tsx#L489) dan [detail lembar pendidikan](src/features/education/paperDetailEntrance.css) | Judul di garis yang stabil meski adegan bergerak. Detail masuk per kelompok dengan jarak pendek | Pertahankan posisi label. Gerakkan satu kelompok sekaligus, tanpa animasi terpisah untuk setiap nama. |
| [4 · Pengalaman serta detail kerja dan organisasi](src/components/sections/WorkExperienceDeskShowcase.tsx#L965) | Judul, pemisah, penunjuk lokasi pada mobile, dan konteks pengalaman yang jelas | Setiap kelompok memuat satu contoh yang sudah tersedia dalam riwayat kerja. Contoh singkat dapat dibaca langsung tanpa membuka dialog tambahan. |
| [5 · Cara Saya Bekerja](src/components/sections/WorkApproachSection.tsx#L139) | Nomor dua digit, garis horizontal, headline pendek, dan kontrol dengan panah diagonal | Pertahankan urutan baca dan bentuk tautan. Gunakan entrance yang lebih pendek dari rangkaian foto dan teks Section 5. |
| [6 · Indeks arsip](src/features/projects/ProjectArchiveSection.tsx#L159) dan [pembaca map](src/features/projects/ArchiveFolder.tsx#L716) | Nomor arsip, judul, isi, dan tindakan detail dibedakan secara visual | Nomor 01–03 menandai urutan. Kertas, tumpukan map, warna kategori, dan efek balik halaman tetap khas Arsip. |
| [Halaman /project/:id](src/features/projects/ProjectPage.tsx) dan [isi artikel](src/features/projects/ProjectArticle.tsx#L36) | Garis awal 32 px, label aksen, kontainer yang sama, tautan 44 px, daftar hasil dengan pemisah | Ini acuan terdekat untuk permukaan, label, keterbacaan daftar, dan tindakan menuju Sertifikasi. |
| [Avatar](src/components/sections/IdentityShowcase.tsx), [Hobby Map](src/components/ui/creative-ledger/HobbyMap.tsx) dan [pita topik](src/components/ui/creative-ledger/KineticMarquee.tsx) | Visual aktif di mode Seni dan satu identitas pilihan untuk peta. Pita sudah berhenti ketika di luar viewport | Setelah pita, berikan ruang kosong 40/48 px. Jika gerak pita masih mengganggu, uji versi statis atau kontrol jeda sebagai perubahan terpisah. Hindari transisi layar penuh kedua. |

## 3. Rancangan konten dan tata letak

### Isi yang dibaca pengunjung

| Elemen | Bahasa Indonesia | English |
| --- | --- | --- |
| Label `h2` | Keahlian Profesional | Professional Skills |
| Kalimat pembuka | Dari transaksi ke laporan. | From transactions to reports. |
| Tautan | Lihat sertifikasi ↘ | View certifications ↘ |
| 01 · `hard_skills` | **Keahlian teknis** — Saat menyiapkan SPT, saya mencocokkan nilai transaksi kena pajak dengan laporan keuangan. | **Technical skills** — I reconciled financial statements with taxable items before filing tax returns. |
| 02 · `soft_skills` | **Ketelitian & kolaborasi** — Sebagai relawan pajak, saya mendampingi wajib pajak saat mengisi SPT Tahunan melalui e-Filing. | **Accuracy & teamwork** — As a tax volunteer, I helped taxpayers file their annual returns through e-Filing. |
| 03 · `skills` | **Perangkat kerja** — Saya memindahkan catatan pembukuan dari kertas ke Excel agar data klien lebih mudah diperiksa. | **Tools** — I moved paper accounting records into Excel so client data was easier to review. |

Contoh disadur dari [magang pajak, relawan DJP, dan digitalisasi pembukuan](src/constants.tsx#L825). Cocokkan ketiganya dengan profil yang dipublikasikan sebelum rilis. Bila konteks sudah tidak sesuai, tampilkan judul dan daftar saja. Jangan menghubungkan kemampuan dengan ID proyek atau sertifikat berdasarkan kemiripan nama.

### Susunan desktop dan ponsel

```text
Desktop mulai 1.024 px

── KEAHLIAN PROFESIONAL
Dari transaksi ke laporan.                            [ Lihat sertifikasi ↘ ]

────────────────────────────────────────────────────────────────────────────
01  Keahlian teknis           Pembukuan                Analisis Laporan ...
    Contoh penerapan          Sistem Administrasi ...  Kepatuhan Pajak
                              ...                      ...
────────────────────────────────────────────────────────────────────────────
02  Ketelitian & kolaborasi   Komunikasi               Berpikir Kritis
    Contoh penerapan          ...                      ...
────────────────────────────────────────────────────────────────────────────
03  Perangkat kerja           [logo] MS Word           [logo] MS Excel   ...
    Contoh penerapan          ...
────────────────────────────────────────────────────────────────────────────

Ponsel

── KEAHLIAN PROFESIONAL
Dari transaksi
ke laporan.
[ Lihat sertifikasi ↘ ]

─────────────────────────────
01  Keahlian teknis
    Contoh penerapan

Pembukuan
Analisis Laporan Keuangan
...
─────────────────────────────
02  Ketelitian & kolaborasi
    Contoh penerapan
...
─────────────────────────────
03  Perangkat kerja
    Contoh penerapan

[logo] MS Word   [logo] MS Excel
...
```

**Desktop.** Gunakan grid `minmax(0,1fr) minmax(0,2fr)` dengan jarak 48 px. Ini menyisakan kira-kira 4/12 untuk judul dan contoh, serta 8/12 untuk isi. Setiap judul sejajar dengan baris pertama di kanan. Daftar dibaca per baris dari kiri ke kanan mengikuti urutan CMS. Kelompok yang pendek tidak perlu dipanjangkan untuk mengejar tinggi kelompok lain.

**Ponsel dan tablet.** Judul, contoh, lalu isi tersusun dalam aliran normal. Mulai 640 px, daftar teks bisa menjadi dua kolom. Logo tetap ditemani nama. Untuk kata panjang gunakan `min-width: 0`, `white-space: normal`, serta `overflow-wrap: anywhere` sebagai perlindungan terakhir. Jika pembesaran teks membuat dua kolom alat terlalu rapat, turunkan menjadi satu kolom berdasarkan ruang aktual.

| Lebar viewport | Gutter dalam kontainer | Komposisi kelompok | Kolom teks | Kolom alat |
| --- | ---: | --- | ---: | ---: |
| 320–639 | 24 px | Bertumpuk | 1 | 2 |
| 640–767 | 40 px | Bertumpuk | 2 | 3 |
| 768–1.023 | 56 px | Bertumpuk | 2 | 4 |
| 1.024–1.199 | 56 px | 4/8 | 2 | 3 |
| ≥1.200 | 56 px | 4/8 | 2 | 4 |

Pengurangan kolom alat pada 1.024 px disengaja. Saat judul pindah ke kiri, lebar efektif daftar berkurang. Verifikasi terhadap panjang nama aktual. Untuk implementasi React, jadikan lebar area alat sebagai penentu jumlah kolom, dengan tabel ini sebagai sasaran visual.

## 4. Token yang dipakai

Acuan utamanya [src/index.css](src/index.css#L5), [Cara Saya Bekerja](src/components/sections/WorkApproachSection.tsx#L508), dan [detail Proyek](src/features/projects/ProjectArticle.tsx#L36). Salinan warna di HTML hanya untuk pratinjau mandiri. Di aplikasi, gunakan utilitas dan variabel yang ada.

| Bagian | Spesifikasi |
| --- | --- |
| Bingkai | `showcase-gutter` dengan lebar maksimum 1.280 px. `pt-10 sm:pt-12` memberi jarak 40/48 px. Pakai `showcase-title-text` di dalam aliran dokumen agar label tidak bertumpuk saat membungkus. `showcase-title-position` tetap untuk adegan overlay. |
| Permukaan | `bg-card dark:bg-background text-foreground` mengikuti artikel Proyek. Putih di tema terang, `#020617` di tema gelap. `border-border` 1 px memisahkan kelompok. Pada bagian bawah beri ruang 56 px sebelum bidang Sertifikasi. |
| Label | Inter 600, kapital, tracking `0.22em`, 12/16 px lalu 14/20 px sejak 640 px. Tambahkan garis horizontal 32 × 1 px dan gap 8 px seperti label kategori proyek. |
| Kalimat utama | Plus Jakarta Sans 700, tracking `-0.04em`, line-height 1,08. Gunakan `clamp(1.875rem, 8.5vw, 2.375rem)` dan mulai 1.024 px `clamp(2rem, 3.2vw, 3.25rem)`. Beri `text-balance`. |
| Judul dan contoh | `h3` Plus Jakarta Sans 700, 20–24 px. Nomor `tabular-nums` 13 px. Jarak ke contoh 8 px. Inter 14/16 px, leading 1,6, maksimum 42ch, `text-muted-foreground`. |
| Daftar dan alat | Daftar Inter 500 ukuran 14/16 px, padding baris 8 px, jarak kolom 24 px. Alat menggunakan logo `object-contain` pada bidang 32/36 px, radius 8 px, dan nama 14 px. |
| Ritme | Jarak label ke kalimat utama 20 px. Jarak pembuka ke kelompok pertama 32/40 px. Padding tiap kelompok 24/32 px per sisi vertikal. |
| Warna dan fokus | Label serta nomor yang disorot memakai `text-accent-foreground`. `bg-primary` untuk garis. Tautan kapsul `min-h-11 rounded-full` dengan garis fokus 2 px dan offset 4 px. Batasi efek cahaya ke interaksi tautan. |

Teks aksen `#1D4ED8` di atas putih memberi rasio kontras sekitar 6,70∶1. `#60A5FA` di atas `#020617` memberi 7,93∶1. Teks sekunder pada dua latar tersebut sekitar 7,58∶1 dan 7,87∶1. Perhitungan ini memakai warna solid. Hindari menambahkan opacity pada teks yang sudah memakai warna sekunder.

## 5. Transisi dan animasi

### Pilihan dari audit 12 video

Penanda waktu mengacu pada [catatan audit yang diberikan](RENCANA-POLES-PORTOFOLIO-SECTION-5-FOOTER.md#1-audit-12-video). Angka enam digit merujuk ke akhir nama berkas rekaman. Saya memakai hasil analisis tertulis. Durasi dan kurva implementasi di bawah adalah usulan untuk diuji pada portofolio.

| Referensi dan momen | Keputusan desain |
| --- | --- |
| **111139 · 00:04.20–00:06.20** | Acuan utama. Penekanan berpindah antarbaris. Terapkan pada nomor dan garis pendek di desktop, sambil membiarkan seluruh konteks terlihat. |
| **111350 · 00:03.59–00:07.18** | Nama di kiri dan materi di kanan saling menjelaskan. Pasangkan narasi dan daftar dalam satu kelompok. Hindari lapisan hasil yang hanya muncul saat hover. |
| **105634 · 00:02.25–00:06.74** | Gunakan satu `activeGroupId` untuk nomor dan garis agar keduanya berubah bersamaan. Tidak perlu ring, cakram, atau lintasan diagonal. |
| **110924 · 00:08.10–00:09.60** | Ambil ide lembar yang masuk fokus untuk entrance satu kelompok. Terapkan translasi 10 px. Simpan tab berwarna dan tumpukan fisik untuk Proyek. |
| **104630 · 00:02.00–00:03.20** dan **111139 · 00:08.99–00:10.49** | Urutan baca dan pergantian bidang solid mengantar pengunjung dari pita topik ke Keahlian, lalu Sertifikasi melalui scroll biasa. |
| **105202 · 00:07.20–00:08.53** dan **105301 · 00:06.50–00:06.83** | Pertahankan stabilitas judul dan posisi dasar. Perubahan sorotan tidak menggeser lebar teks. Efek putar sampul tidak diperlukan untuk mengenali alat. |
| **104817 · 00:01.67–00:03.33** dan **110246 · 00:01.38–00:04.15** | Kedalaman tumpukan berguna untuk objek visual. Daftar keahlian lebih mudah dibandingkan bila semuanya berada di bidang datar. |
| **110632 · 00:02.57–00:07.71** | Bingkai yang stabil berguna untuk logo. Hindari lajur horizontal kedua sesudah pita topik. |
| **pixel transition · 00:04.77–00:05.58** dan **110023 · 00:05.70–00:06.70** | Pixel dan blok penutup tetap menjadi referensi transisi berbasis media. Jembatan Section 5 → 6 sudah memiliki efek khusus tersebut. |

### Urutan gerak yang diusulkan

| Pemicu | Perilaku | Durasi |
| --- | --- | --- |
| Pengunjung melewati pita topik | Label `h2` langsung terlihat. Saat 20% pembuka masuk layar, tampilkan judul utama serta tautan dari `y:10px` ke 0 dan opacity 0 ke 1. | 360 ms, satu kali per mount |
| Kelompok mulai terlihat | Amati 20% tiap kelompok pendek. Jika isi CMS panjang, amati blok judul dan konteks saja. Gerakkan judul, contoh, dan daftar sebagai satu unit. | 320 ms, 10 px. Saat beberapa kelompok masuk bersamaan, beri jeda 0/60/120 ms. Kelompok yang baru masuk belakangan mulai tanpa antrean. |
| Pengunjung membaca di desktop | Ketika kelompok memotong garis imajiner pada 45% tinggi viewport, ubah nomor dan bentangkan segmen 32 × 2 px dari kiri memakai `scaleX`. Teks selalu berkontras penuh. | Warna 150 ms, garis 200 ms. Hanya satu nomor dan garis aktif. |
| Pointer di atas tautan atau fokus keyboard | Bingkai lebih jelas, panah bergerak 3 px ke kanan bawah. Fokus mempunyai outline sendiri yang langsung terlihat. | Warna dan panah 150 ms, bayangan 200 ms |
| Tautan diaktifkan | Tuju `#certifications` dengan tautan asli. Jika menggunakan Lenis, mulai preload tujuan, ikuti pola navigasi Section 5, dan pindahkan fokus saat tiba. | Langsung untuk tautan asli dan reduced motion. Bila memakai Lenis, gunakan pola 850 ms yang sudah ada dan izinkan interupsi. |
| Konten diakses melalui hash, fokus, atau scroll cepat | Tampilkan posisi akhir segera bila fokus datang sebelum animasi selesai. Hindari menutupi target navigasi. Jangan ulangi entrance saat bahasa, tema, atau hasil fetch berubah. | 0 ms jika perlu melewati efek |

**Token gerak.** Di [motion-tokens.ts](src/lib/motion-tokens.ts), `MOTION_DURATIONS.fast` dan `normal` bernilai 0,15 dan 0,2 detik. Pakai keduanya. Tambahkan konstanta terpusat untuk entrance 0,32/0,36 detik, jeda 0,06 detik, jarak 10 px, dan kurva `[0.22, 1, 0.36, 1] as const` bila diterapkan di Motion. Kurva itu sudah dipakai di [Arsip](src/features/projects/projectArchive.css#L11) dan [detail Pendidikan](src/features/education/paperDetailEntrance.css). Kurva `outQuint` di berkas token berbeda. Jangan mengubah nilai global lama hanya untuk menyesuaikan Keahlian.

**Pengurangan gerak.** [App](src/App.tsx#L49) sudah menggunakan `MotionConfig reducedMotion="user"`. Di Keahlian, gunakan juga `useReducedMotion()`. Lewati transformasi, perubahan opacity yang tertunda, animasi garis, dan smooth scroll buatan. Pada mobile gunakan nomor berwarna tetap. Tidak diperlukan listener pointer untuk baris informasi. Jika pengukuran menunjukkan penanda baca mengganggu, lepas efek tersebut tanpa menyentuh isi.

**Batas dekorasi.** Lepas pemakaian [GuitarStringDivider](src/components/ui/creative-ledger/GuitarStringDivider.tsx) dari bagian ini. Garis bawah Perangkat kerja sudah cukup sebagai penutup. Bila pemindai tetap diinginkan sebagai eksperimen, batasi pada kotak logo yang ditunjuk paling lama 200 ms, gunakan event lokal, dan matikan pada touch serta reduced motion. Label dan logo selalu tersedia. Jangan mengaktifkan pemindai dan penanda baca secara bersamaan.

## 6. Rencana implementasi React

### Tahap 1 · Pisahkan data dan teks dari presentasi

1. Pertahankan node `section#skills`, ref, [useSectionPreload(ref, 2)](src/hooks/useSectionPreload.ts), tiga permintaan paralel, `AbortController`, serta urutan `order`. Hindari mengambil semua data saat Hero baru dimuat. Tetap dukung akses langsung `/#skills`.
2. Di [Skills.tsx](src/components/sections/Skills.tsx), ambil `id, name, name_id, order` untuk soft/hard skills. Untuk alat, ambil `id, name, logo_url, order` sesuai kolom yang dipakai. [API](src/lib/api/skills.ts) dan [editor alat](src/components/admin/managers/SkillManager.tsx#L367) tidak mensyaratkan `name_id` untuk produk. Hindari mengandalkan kolom yang tidak dijamin skema.
3. Normalisasikan data menjadi kelompok `hard`, `soft`, `tools` dengan item bertipe `{ id, label, logo? }`. Untuk bahasa Indonesia, prioritaskan `name_id` yang sudah di-trim lalu `name`. Gunakan nama merek alat apa adanya. Pakai ID CMS sebagai key. Beri item cadangan ID konstan lintas bahasa, terpisah dari label terjemahan.
4. Periksa hasil dan error per kueri. Bila satu tabel gagal atau kosong, gunakan hanya daftar cadangan kelompok tersebut sesuai perilaku saat ini. Dua respons yang valid tetap tampil. Abaikan request yang dibatalkan. Jika kedua sumber suatu kelompok kosong, hilangkan kelompok beserta garisnya. Jika semua kosong, sisakan pesan singkat dwibahasa dan akses Sertifikasi.
5. Tambahkan label, contoh, serta teks CTA dalam [translations](src/constants.tsx) dan tipe [Translation](src/types/index.ts#L76). Gunakan kembali `skillsHeader`. Sesuaikan `skillsSub` menjadi kalimat pembuka. Periksa [tipe skill](src/types/skill.ts) sebelum menghapus `any`. Tidak perlu perubahan tabel, migrasi, atau menu admin.

**Syarat selesai.** Pergantian bahasa mengubah teks tanpa fetch ulang. Urutan dari CMS dan ID item tetap stabil. Daftar bawaan tidak tampil sebagai data CMS ketika aplikasi masih menunggu.

### Tahap 2 · Bangun versi statis terlebih dahulu

- Di `Skills.tsx`, ganti header tengah, dock, serta tiga kartu dengan label `h2`, pembuka, CTA, dan tiga `h3`. Pasangkan `aria-labelledby="skills-heading"` dengan ID judul. Gunakan `ul/li` untuk daftar, sembunyikan nomor dekoratif dari pembaca layar, dan hindari `tabIndex` pada informasi statis.
- Buat komponen lokal `SkillGroup` untuk ketiga kelompok dan `ToolList` untuk media. Gunakan [AssetImage](src/components/ui/creative-ledger/AssetImage.tsx) dengan `defer`, `getSafeImageUrl`, ruang logo yang telah ditentukan, `alt=""` bila nama sudah berdampingan, serta fallback inisial atau ikon netral. Pastikan gambar rusak tidak menghilangkan nama.
- Pertahankan header dan CTA selama pemuatan. Ganti spinner tunggal dan perkiraan tinggi lama 71,7–132 rem dengan kerangka baris statis berdasarkan proporsi baru. Ukur lagi memakai ukuran data tipikal tiap breakpoint. Batasi `aria-busy` pada area daftar yang sedang berubah. Periksa apakah posisi Sertifikasi bergeser ketika hasil datang.
- Hentikan render `UFOScanner`, `TechnicalCarousel`, dan variasi flip `SkillLogoBox` di Keahlian beserta listener yang hanya digunakan efek tersebut. Audit ekspor [ui/index.ts](src/components/ui/index.ts) sebelum membersihkan kode tak terpakai. Pertahankan komponen bersama yang masih diperlukan halaman lain.

**Syarat selesai.** Pada 390 × 844 px, contoh dan setidaknya tiga keahlian teknis terlihat dalam layar pertama dengan data contoh. Tidak ada label terpotong, ketergantungan hover, atau gulir bersarang.

### Tahap 3 · Sambungkan navigasi dan cek batas section

- Tautan `href="#certifications"` menuju [section yang tersedia](src/components/sections/Certifications.tsx#L92). Beri tujuan `tabIndex={-1}` dan nama yang terhubung ke judul, tanpa mengubah desain galerinya. Gunakan `focus({preventScroll:true})` setelah perpindahan yang dipicu pengunjung. Hindari memindahkan fokus karena scroll biasa.
- Pada [Navbar](src/components/layout/Navbar.tsx#L91) dan [Sidebar](src/components/layout/Sidebar.tsx#L38), uji navigasi dari atas dan bawah. Keduanya menghitung posisi Y secara eksplisit. Bila header tetap menutupi label, perhitungkan tinggi header yang terlihat dalam perhitungan tujuan. `scroll-margin-top` saja tidak mengubah koordinat yang dihitung manual.
- Periksa pembukaan langsung dari `/#skills` dan `/?mode=seni#skills` setelah komponen lazy di atas mengubah ukuran. Pembacaan hash oleh hook preload menyiapkan data. Verifikasi posisi scroll secara terpisah. Jika meleset, lakukan koreksi satu kali setelah layout siap dan hentikan segera setelah ada input pengguna.
- Pertahankan `#my-projects`, alur kembali dari `/project/:id`, urutan Avatar dan Hobby Map, dan [Smart Edge Panel](src/components/layout/SmartEdgePanel.tsx). Periksa area pegangan kiri saat tertutup dan posisi tombol ketika panel terbuka. Tidak ada rute Keahlian atau dialog baru.

**Syarat selesai.** Klik, tap, Enter, Back, dan navigasi hash berakhir di lokasi yang benar. Fokus keyboard tetap terlihat. Pengguna masih dapat menuju Sertifikasi saat data Keahlian lambat.

### Tahap 4 · Tambahkan motion secara bertahap

Terapkan entrance satu kali per blok dengan `motion/react`. Gunakan observer terpisah untuk penanda baca desktop. Tentukan batas tipis di 45% tinggi layar melalui `rootMargin` berbasis piksel, hitung ulang ketika viewport berubah, lalu putuskan observer pada unmount. Gunakan satu nilai ID yang bisa kosong. Status ini hanya mengatur dekorasi sehingga tidak memerlukan `aria-selected` atau live region. Hindari `requestAnimationFrame` yang terus berjalan dan pembacaan layout pada setiap gerakan pointer.

Pisahkan perubahan struktur dan animasi agar versi tanpa animasi dapat dipertahankan jika hasil pengujian buruk. Tidak perlu pustaka animasi atau aset baru.

## 7. Pemeriksaan dan kriteria rilis

**Sudah diperiksa pada HTML.** Chrome lokal memeriksa lebar 320, 375, 390, 440, 640, 768, 1.024, 1.280, dan 1.440 px, masing-masing pada ID/EN dan tema terang/gelap, total 36 kombinasi. Dalam pengujian ini tidak terdeteksi overflow horizontal. Tiga daftar dan 11 logo lokal tersedia. Tinggi tautan minimal 44 px. Uji terpisah juga memeriksa perpindahan fokus ke Sertifikasi dan kembali, pengulangan animasi, reduced motion, serta nama MS Word saat logo sengaja dibuat gagal.

**Masih perlu dilakukan sesudah integrasi.** Pratinjau berdiri sendiri tidak mencakup header produksi, Lenis, Smart Edge, data CMS aktif, atau keseluruhan Sertifikasi. Uji lokal memblokir permintaan eksternal, termasuk Google Fonts. Pastikan tampilan akhir dengan Inter dan Plus Jakarta Sans yang benar-benar sudah dimuat.

| Uji | Kriteria lulus |
| --- | --- |
| Visual dan ukuran | Bandingkan garis judul dengan Pendidikan, Pengalaman, dan artikel proyek. Ulangi sembilan lebar di atas, 200% zoom, nama alat panjang, dan minimal satu ponsel nyata jika tersedia. Tidak ada teks yang bertabrakan. |
| Data | Uji respons berisi, lambat, satu tabel kosong, kegagalan sebagian, semua kosong, logo rusak, dan pengurutan ulang. Dua kelompok yang valid tetap terbaca saat satu gagal. |
| Navigasi | Uji kedua mode, dua bahasa dan tema, Tab/Shift+Tab, Enter, tap, Back, pembukaan langsung, serta scroll balik cepat. Periksa fokus memakai pembaca layar. Tidak ada aksi penting yang bergantung pada hover. |
| Performa | Jalankan `npm run lint` yang memanggil `tsc --noEmit`, lalu `npm run build` dan `npm run preview`. Bandingkan rekaman Performance sebelum dan sesudah dengan ukuran layar, cache, dan data sama pada jalur Proyek → Keahlian → Sertifikasi. |
| Gerak | Periksa perubahan layout saat data atau font tiba, frame yang terlewat pada 60 Hz, serta pelepasan observer. Bila ada gangguan berulang, nonaktifkan penanda baca dahulu. Pastikan semua isi terbaca pada reduced motion. |

## 8. Skill yang dipakai

Pencarian `find-skills` melalui [direktori skills.sh](https://skills.sh/) dan `npx skills find "motion patterns"` dicocokkan dengan [skills-lock.json](../skills-lock.json). Ketiga skill sudah tersedia di workspace sehingga tidak ada instalasi tambahan. Statistik direktori dapat berubah. Perintah di bawah hanya untuk mereproduksi lingkungan di workspace lain.

| Skill dan sumber | Penerapan | Perintah bila dibutuhkan di tempat lain |
| --- | --- | --- |
| [motion-patterns](https://www.skills.sh/affaan-m/ecc/motion-patterns) dari [affaan-m/ECC](https://github.com/affaan-m/ECC), sekitar 10,5 ribu instalasi menurut CLI | Entrance sekali, token gerak terpusat, serta jeda pendek antarkelompok | `npx skills add affaan-m/ecc@motion-patterns` |
| [responsive-design](https://skills.sh/wshobson/agents/responsive-design) dari [wshobson/agents](https://github.com/wshobson/agents), sekitar 24,5 ribu instalasi di direktori | Grid berdasarkan ruang aktual, pembungkusan nama, dan breakpoint | `npx skills add wshobson/agents@responsive-design` |
| [accessibility-compliance](https://skills.sh/wshobson/agents/accessibility-compliance) dari [wshobson/agents](https://github.com/wshobson/agents), sekitar 16,3 ribu instalasi di direktori | Struktur heading, fokus, alternatif logo, keyboard, touch, dan reduced motion | `npx skills add wshobson/agents@accessibility-compliance` |

