# Section 7 · Tiga kategori keahlian dalam satu accordion

**Usulan untuk ditinjau** · [Buka pratinjau interaktif](PRATINJAU-ACCORDION-KEAHLIAN.html) · [Lihat komponen saat ini](src/components/sections/SkillsOverview.tsx)

Saya merekomendasikan tiga baris selebar area konten. Saat pengunjung tiba dari Proyek, ia langsung melihat tiga kategori. Seluruh baris dapat ditekan. Isinya terbuka tepat di bawah judul, sehingga pengunjung bisa membaca contoh kerja dan daftar keahlian sambil tetap berada di halaman yang sama.

**Cara menilai dalam satu menit**

Buka HTML dari folder proyek. Arahkan kursor ke 01, lalu ke 02. Klik 02 dan arahkan kursor kembali ke 01. Contoh kerja untuk 02 harus tetap terbuka. Klik 03 untuk beralih ke logo perangkat. Tekan lagi untuk menutup. Coba juga tombol bahasa, tema dan putar ulang di bilah pratinjau. Bilah itu hanya untuk peninjauan. Tombol sertifikasi menampilkan tujuan simulasi.

## 1. Bagian dari dua referensi yang paling berguna

Saya menggunakan dua tangkapan layar referensi untuk menilai tampilan diam, dua rekaman untuk menilai urutan gerak, dan gambar 5 untuk menentukan bagian portofolio yang dipertahankan. Waktu di tabel menunjukkan cuplikan yang diamati. Durasi implementasi di bagian 4 adalah usulan untuk portofolio.

| Rekaman dan waktu | Yang tampak | Keputusan untuk Section 7 |
| --- | --- | --- |
| PLABS · `100206.mp4` · 00:00 dan 00:12.73 | Tiga judul besar rata tengah dengan pembatas tipis. Jarak antarkata terlihat biasa sebelum interaksi. | Tiga judul berada di sumbu tengah yang sama. Nomor dan tanda buka mendapat kolom tepi yang sama lebar. |
| PLABS · 00:01.25–00:01.82 | Judul pertama merenggang di antara “+” dan “AI”. Objek kecil terlihat lewat celah yang membuka. Garis biru memanjang ke kanan dan muncul kata kunci kecil di sekitarnya. | Sisipkan satu benda yang berhubungan dengan pekerjaan. Jadikan garis biru pembatas bawah baris yang disorot. Daftar istilah sebenarnya baru muncul dalam panel. |
| PLABS · 00:03.53–00:04.03 dan 00:07.27 | Celah judul lama menutup, gambar berganti saat berpindah baris, judul lain tampak redup. | Tutup celah lama sambil membuka celah baru. Pertahankan kontras dua judul lain supaya pengunjung tetap bisa membandingkan pilihan. |
| Cretivox · `100351.mp4` · 00:00 dan 00:01.97–00:02.30 | Nomor kecil di kiri, judul besar dan emoji di tengah. Pita hitam tumbuh dari tengah ke atas dan bawah. Teks dan nomor menjadi putih, emoji tetap berwarna. | Gunakan nomor 01–03 dan balikkan pasangan warna sesuai tema. Biarkan ilustrasi tetap berwarna. |
| Cretivox · 00:04.37–00:04.66 dan 00:05.09–00:05.45 | Setelah sorotan, muncul lembar detail gelap dengan sudut membulat, latar meredup, ringkasan dan tombol tutup. | Pisahkan tahap pratinjau dari tahap membaca. Klik membuka detail di bawah judul. Tanda minus menjadi kontrol tutup di tempat yang sama. |
| Cretivox · 00:07.27–00:10.91, 00:14.55–00:15.36 dan 00:16.23–00:16.60 | Wajah ilustratif berganti di atas daftar, detail bisa digulir, lalu indeks kembali terlihat saat ditutup. | Gunakan ilustrasi tetap per kategori. Gulir halaman utama tetap aktif dan tidak ada objek yang menutupi nama keahlian. |

**Mengapa panel inline?** PLABS memperlihatkan cara menyorot sebuah pilihan. Cretivox memperlihatkan cara memisahkan indeks dari detail. Untuk tiga kelompok keahlian, judul yang tetap berada di halaman bisa sekaligus menjadi tombol buka dan tutup. Ini menghemat langkah saat pengunjung berpindah dari keahlian pajak ke perangkat yang digunakan.

## 2. Bentuk yang akan dilihat pengunjung

Pertahankan label **Keahlian Profesional**, garis biru pendek, judul **Dari transaksi ke laporan.** dan tombol **Lihat sertifikasi ↘** seperti gambar 5. Perubahan dimulai di bawah garis pemisah pertama. Judul kategori rata tengah, sementara contoh kerja dan daftar tetap rata kiri agar mudah dipindai.

| Baris | Saat disorot di desktop | Isi ketika dibuka |
| --- | --- | --- |
| 01 · Keahlian teknis | Keahlian **[buku dan kalkulator]** teknis | Contoh mencocokkan transaksi kena pajak dengan laporan keuangan saat menyiapkan SPT. Daftar dimulai dengan Pembukuan dan Analisis Laporan Keuangan. |
| 02 · Ketelitian & kolaborasi | Ketelitian & **[jabat tangan]** kolaborasi | Pengalaman mendampingi wajib pajak saat e-Filing. Daftar memuat Komunikasi, Berpikir Kritis, dan keterampilan lain. |
| 03 · Perangkat kerja | Perangkat **[laptop]** kerja | Contoh memindahkan catatan pembukuan ke Excel. Tampilkan logo beserta nama aplikasi agar pengunjung dapat mengenali perangkat meski logonya kurang familiar. |

**Saat awal, ketiganya tertutup.** Keuntungannya, pengunjung dapat melihat ketiga pilihan sekaligus. Konsekuensinya, daftar pajak membutuhkan satu klik. Tanda **+** selalu terlihat untuk memberi petunjuk. Jika setelah peninjauan rincian pajak perlu langsung terlihat, alternatif terkecil adalah membuka 01 sejak awal hanya pada kunjungan pertama. Rekomendasi utama tetap semua tertutup agar tampilan awal sesuai kedua referensi.

### Aturan interaksi

| Tindakan | Perilaku yang diharapkan |
| --- | --- |
| Arahkan kursor atau fokuskan tombol dengan Tab | Sorot satu judul. Panel yang sedang dibaca tetap terbuka. Saat kursor keluar, kembalikan sorotan ke fokus keyboard atau kategori terbuka. |
| Klik, ketuk, Enter, atau Spasi | Seluruh baris adalah satu tombol. Tanda + berubah menjadi −. Contoh dan daftar muncul bersama di bawahnya. Satu ketukan cukup di layar sentuh. |
| Pilih kategori lain | Panel lama mulai menutup dan panel baru mulai membuka bersamaan. Tanda − tetap menandai panel yang benar-benar terbuka saat kursor meninjau pilihan lain. |
| Klik judul terbuka atau tekan Escape dari area kontrol | Tutup detail. Fokus kembali ke tombol yang mengendalikan panel itu. Semua kategori boleh tertutup. |
| Gulir halaman | Pertahankan pilihan. Hindari pergantian panel otomatis. Jika berpindah dari daftar panjang membuat judul baru keluar dari tepi atas, koreksi posisinya seperlunya dan batalkan ketika pengguna mulai menggulir. |
| Ubah bahasa atau tema | Simpan pilihan berdasarkan ID `hard`, `soft`, atau `tools`. Untuk label Inggris satu kata seperti “Tools”, tempatkan objek setelah kata tersebut. |

## 3. Komposisi dan token yang dipertahankan

Ikuti [panduan Section 5 hingga footer](RENCANA-POLES-PORTOFOLIO-SECTION-5-FOOTER.md#keahlian) dan [token global](src/index.css). Susunan 4/12 dan 8/12 dari gambar 5 pindah ke dalam panel. Dengan demikian, membuka kategori mengembalikan struktur baca yang sudah dikenal.

| Elemen | Spesifikasi usulan |
| --- | --- |
| Kontainer | `showcase-gutter` maksimal 1280 px, jarak horizontal 24 / 40 / 56 px. Jarak atas 40 px, lalu 48 px mulai 640 px. Pertahankan `showcase-title-text`. |
| Tipografi | Plus Jakarta Sans 700 untuk judul pengantar, 600 untuk kategori. Inter untuk nomor, contoh dan daftar. Ukuran desktop kategori `clamp(1.9rem, 4.35vw, 4.125rem)` dengan jarak huruf −0,04 em. |
| Baris | Garis 1 px memakai `border`, tinggi minimum 100–138 px mulai 640 px. Nomor memakai angka tabular. Lebar area plus di kanan sama dengan area nomor di kiri. |
| Tema gelap | Latar #020617, teks #F8FAFC, contoh #94A3B8, nomor #60A5FA, garis aktif #3B82F6. Sorotan memakai bidang #F8FAFC dengan teks #0F172A. |
| Tema terang | Latar #FFFFFF, teks #0F172A, contoh #475569, nomor #1D4ED8, garis aktif #2563EB. Sorotan memakai bidang #0F172A dengan teks #F8FAFC. |
| Desktop ≥1024 px | Kolom kiri 1/3 dengan label “Contoh penerapan” dan contoh singkat. Kolom kanan 2/3, daftar dua kolom atau logo perangkat sesuai ruang. Hanya kepala baris yang membalik warna. |
| Tablet 640–1023 px | Contoh di atas daftar dua kolom. Logo menyesuaikan ruang. Tinggi panel mengikuti panjang teks. |
| Ponsel <640 px | Baris minimal 96 px, judul 20–28 px dan ilustrasi kecil tetap di ujung judul seperti Cretivox. Judul 02 boleh menjadi dua baris. Deskripsi dan daftar satu kolom, perangkat dua kolom selama ruang cukup. |

## 4. Urutan animasi dan transisi

Gunakan kurva `SHOWCASE_REVEAL.ease` yaitu `cubic-bezier(.22, 1, .36, 1)` dari [motion-tokens.ts](src/lib/motion-tokens.ts). Gerak dimulai cepat dan berhenti halus. Durasi 150, 200 dan 300 ms mengikuti `MOTION_DURATIONS`. Durasi tutup 240 ms serta jeda detail di bawah merupakan usulan khusus untuk accordion.

| Pemicu | Waktu | Apa yang bergerak |
| --- | --- | --- |
| 20% area pengantar atau judul baris terlihat | Pengantar 360 ms, baris 320 ms dengan jeda 0 / 60 / 120 ms | Muncul sekali dari 10 px di bawah sambil berubah dari transparan menjadi penuh. Lewati saat masuk langsung ke `#skills` atau fokus sudah berada di sana. |
| Kursor masuk atau fokus keyboard | 0–200 ms | Bidang kontras tumbuh dari garis tengah secara vertikal. Potong lapisan warna terbalik memakai `clip-path: inset(50% 0)` menuju `inset(0)`. Nomor, tulisan dan ikon berubah bersama bidang agar teks tidak memudar di atas warna yang serupa. |
| Bersamaan dengan sorotan | 0–300 ms | Di desktop celah di dalam judul tumbuh dari 0 ke 1,57 em. Ilustrasi masuk dari 4 px di bawah dan skala 0,88 ke 1. Garis biru 2 px memanjang dengan `scaleX(0 → 1)` dari kiri. Tinggi tombol tetap. |
| Kursor keluar | 150–300 ms | Pita kembali ke tengah, garis memendek dan celah menutup. Pada panel yang terbuka, ilustrasi serta tanda − tetap terlihat. |
| Klik atau ketuk | 0–150 ms dan 0–320 ms | Batang vertikal + berputar 90° hingga menyatu dengan garis horizontal. Pada saat yang sama panel membuka sesuai tinggi isi, memakai grid satu baris dari `0fr` ke `1fr`. |
| Isi panel mulai muncul | Contoh 60–260 ms, daftar 100–300 ms | Opasitas naik dan posisi vertikal bergerak 8 px ke atas. Seluruh daftar atau grup logo masuk bersamaan agar item kesepuluh langsung bisa dibaca. |
| Tutup atau pindah | Isi menghilang dalam 120 ms, panel menutup dalam 240 ms | Balik arah dari posisi saat ini jika pengguna menekan lagi. Saat pindah, panel tujuan langsung memulai siklus bukanya. |
| Pengurangan gerak aktif | Seketika | Matikan perpindahan, animasi masuk, jeda dan pengguliran halus. Pertahankan warna, garis, fokus, ilustrasi dan tanda +/−. |

Contoh untuk baris 01 saat memakai mouse, pengunjung melihat **Keahlian teknis**. Dalam sekitar 0,3 detik, buku dan kalkulator muncul di antara kedua kata. Saat diklik, yang terbuka adalah ruang tepat di bawah garis biru. Pada akhir 0,32 detik, contoh SPT dan sepuluh keahlian dalam contoh sudah dapat dibaca. Tidak ada jeda menunggu animasi sorotan selesai.

Saya akan menghindari kata acak yang bergerak di sekitar judul, objek mengikuti kursor, latar seluruh halaman yang meredup dan efek piksel pada daftar. Setelah visual Proyek yang padat, perhatian pengunjung perlu cepat kembali ke istilah akuntansi dan perpajakan.

## 5. Aset yang diperlukan

Ketiga ilustrasi sudah ada di proyek. Pratinjau menggunakan berkas berikut. Klik nama aset untuk melihat aslinya.

| Kategori | Berkas lokal | Penggunaan |
| --- | --- | --- |
| 01 | [Buku dan kalkulator](src/assets/landing/hero/props/ledger-calc.webp) · sekitar 5 KiB | Menghubungkan area keahlian dengan properti bertema akuntansi dari Hero. |
| 02 | [Ilustrasi jabat tangan](public/assets/creative-ledger/work/avatars/Business%20Mentorship%20Handshake.webp) · sekitar 137 KiB | Menghubungkan kerja sama dengan ilustrasi personal dari area pengalaman. |
| 03 | [Laptop terbuka](src/assets/landing/work/laptop-open.webp) · sekitar 124 KiB | Mengantar pembaca ke daftar perangkat kerja. |
| Isi 03 | [Koleksi logo](public/assets/tools/) | Pratinjau memakai 11 logo lokal. Produksi memakai URL hasil `usePortfolioSkills` dan huruf awal bila logo gagal dimuat. |
| Kontrol | Dua garis CSS untuk +/− dan `ArrowDownRight` yang sudah dipakai tombol sertifikasi | Ikon tetap tajam pada ukuran berbeda. Tidak perlu pustaka animasi atau ikon tambahan. |

**Optimasi saat integrasi.** Gunakan [AssetImage](src/components/ui/creative-ledger/AssetImage.tsx) dan pemetaan [landingImage](src/lib/landingMedia.ts) untuk gambar yang sudah memiliki versi web. Siapkan versi transparan sekitar 180–200 px untuk jabat tangan dan laptop jika ukuran transfer masih besar. Jangan timpa gambar asli yang dipakai di section lain. Tetapkan dimensi sebelum gambar selesai dimuat. Ketika aset gagal, rapatkan judul dan pertahankan tombol beserta namanya. Ilustrasi bersifat dekoratif dengan `alt=""`.

## 6. Tahapan implementasi setelah rancangan disetujui

1. **Pertahankan sumber data dan urutan halaman.** [HomePage.tsx](src/app/HomePage.tsx) tetap memasok `skills.data` ke [SkillsOverview.tsx](src/components/sections/SkillsOverview.tsx) di Section 7 dan [Skills.tsx](src/components/sections/Skills.tsx) di Section 8. [usePortfolioSkills.ts](src/hooks/usePortfolioSkills.ts) sudah membaca `hard_skills`, `soft_skills`, dan `skills`, mengurutkan isi serta memilih bahasa dan data cadangan tiap grup. Membuka baris tidak memicu kueri tambahan. Biarkan `#skills`, `#skills-backup`, mode kreator dan subhalaman tetap berfungsi.
2. **Ubah isi di bawah pengantar Section 7.** Di `SkillsOverview`, pertahankan `sectionRef`, header, `showCertificates`, `preloadSection` dan perilaku Lenis ke `#certifications`. Ubah hasil `visible.map` menjadi tiga judul `h3` yang masing-masing berisi satu `button type="button"` dan sebuah panel setelah judul. Pakai kembali `ToolList` dan daftar teks saat ini. Tambahkan label “Contoh penerapan” dan “In practice” di [terjemahan](src/constants.tsx) serta tipe yang terkait.
3. **Pisahkan sorotan dari pilihan.** Simpan `openId` dengan nilai awal `null`. ID yang disorot mengikuti kursor aktif, lalu fokus keyboard, lalu `openId`. Hanya tindakan aktivasi yang mengubah `openId`. Hapus logika penanda otomatis pada 45% tinggi layar di `useGroupMotion` dan pertahankan animasi masuk sekali. Gunakan ID yang stabil untuk kategori dan label. Pengunjung tetap membaca kategori yang sama ketika bahasa berubah.
4. **Bangun visual dan gerak lokal.** Gunakan satu nama tombol yang dapat dibaca teknologi bantu, sembunyikan lapisan visual duplikat dan nomor dekoratif dari pembaca layar. Hubungkan `aria-expanded`, `aria-controls`, `role="region"` dan `aria-labelledby`. Saat tertutup, isi memakai `inert` dan `aria-hidden`. Lapisi isi dengan pembungkus `min-height: 0` dan `overflow: hidden`. Letakkan padding di dalamnya agar tidak tersisa ruang saat tertutup. Batasi gaya baru ke komponen ini.
5. **Tangani data yang berubah.** Tampilkan kerangka pemuatan hanya di panel yang dibuka dan teruskan `aria-busy`. Jika hasil satu tabel kosong atau gagal, gunakan mekanisme cadangan grup itu. Sembunyikan grup yang benar-benar kosong setelah cadangan diperiksa. Bersihkan pilihan yang sudah hilang dan pindahkan fokus ke tombol terdekat bila diperlukan. Gunakan `copy.empty` jika seluruh grup kosong.
6. **Uji bersama halaman penuh.** Jalankan lint pada komponen yang berubah dan build proyek. Periksa jarak setelah Proyek, posisi tombol saat panel di atas menutup, ukuran gulir Lenis, navigasi langsung dari menu menuju `#skills`, CTA sertifikasi serta tombol Kembali. Bandingkan isi Section 7 dengan cadangan di Section 8 dalam bahasa yang sama.

## 7. Kriteria penerimaan dan batas pratinjau

- [x] Pratinjau awal menampilkan ketiga judul dan seluruh panel tertutup. Hover tidak membuka isi.
- [x] Di Chrome lokal, Tab dan Enter membuka 01, Spasi mengalihkan pilihan ke 02, Escape menutup dan menjaga fokus. Simulasi ketukan berpindah ke 03. Hanya satu panel terbuka setelah perpindahan.
- [x] Pada lebar 320, 375, 390, 640, 768, 1024, 1280, 1440 dan 1920 px tidak terdeteksi luapan horizontal. Ketiga ilustrasi dan logo lokal termuat. Pada lebar 320 px, judul 02 membungkus dua baris dengan ruang untuk tanda +.
- [x] Tema terang dan gelap serta penggantian bahasa ID/EN tersedia. Saat pengurangan gerak aktif, pergantian panel menyisakan nol animasi berjalan. Tautan sertifikasi mencapai tujuan simulasi.
- [ ] Saat integrasi, uji Safari dan Firefox, pembaca layar, perangkat sentuh fisik, zoom 200%, nama CMS panjang, data lambat, data kosong, logo gagal dan perpindahan kategori cepat saat animasi masih berjalan.
- [ ] Periksa pengukuran akhir dengan font produksi dan aplikasi lengkap, termasuk kedua mode portofolio, CTA, hash, posisi gulir dan cadangan Section 8.

**Ruang lingkup peninjauan.** HTML berdiri sendiri di dalam folder proyek dan memerlukan aset lokal di jalur relatif yang tertera. Daftar bahasa Indonesia untuk 01 dan 02 mencontoh gambar 5. Daftar 03 mengambil contoh lokal karena bagian itu berada di luar tangkapan layar. Data pratinjau dan terjemahan Inggris bersifat ilustratif. Pratinjau tidak membaca Supabase. Pengujian Chrome memblokir permintaan eksternal sehingga memakai font sistem cadangan. Saat koneksi tersedia, HTML meminta Inter dan Plus Jakarta Sans. Perubahan produksi pada bagian 6 masih berupa rencana.
