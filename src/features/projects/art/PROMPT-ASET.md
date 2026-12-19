# Arsip proyek · Panduan aset Section 6

Arsip sudah berfungsi memakai SVG, CSS, gambar proyek dari CMS, dan logo portofolio. Enam aset pertama di bawah bersifat opsional. Anda bisa mengganti satu per satu, tanpa mengganti tampilan lama di Section 7.

## Cara memakai

1. Pilih satu aset per generasi. Salin prompt utama dan negative prompt pasangannya. Bila generator hanya punya satu kolom, tempel keduanya dan awali bagian kedua dengan “Avoid the following”.
2. Gunakan mode tekstur berulang untuk empat permukaan kertas. Uji hasil sebagai ubin 3 × 3. Tolak hasil dengan pola garis sambungan, huruf, titik gelap dominan, atau arah bayangan. Detail halus akan diperkecil ke ubin 180 px di web.
3. Gunakan mode transparansi asli untuk klip dan cap. Periksa di atas latar hitam dan putih. Rongga klip dan bagian tengah cap harus tembus. Ekspor sebagai WebP dengan alpha. Mengganti ekstensi berkas saja tidak mengonversi gambar.
4. Simpan aset 01–06 sesuai nama di folder ini, `src/features/projects/art/`. Vite membaca berkas saat build. Muat ulang server pengembangan jika baru menambahkan berkas. Untuk mengembalikan tampilan awal, pindahkan aset opsional dari folder ini dan build ulang.
5. Gunakan aset 07–13 sebagai panduan alternatif untuk kolom sampul atau galeri di CMS. Utamakan tangkapan layar asli. Jika tidak ada sumber yang dapat diperlihatkan, pertahankan gambar lama. Jangan unggah data pribadi, nomor pajak, transaksi asli, atau informasi rahasia ke generator.

## Bagian yang dikendalikan aplikasi

- Tumpukan map memakai satu tekstur netral. Warna map, potongan tab asimetris, tulang binder tengah, gerak laci buka, dan area klik diatur aplikasi. Palet map Creative Ledger mencakup #172554 (Navy), #047857 (Emerald), #2563EB (Cobalt), #D4B483 (Archival Manilla Kraft), #1E293B (Slate), #9A3412 (Terracotta), #3730A3 (Indigo), dan #0F766E (Teal).
- A adalah lembar Ringkasan Eksekutif bergaya buku besar akuntansi (`#FAF9F4`). B adalah kartu Audit Hasil & KPI (`#DCEBE3`). C adalah kartu Lampiran Galeri (`#F5F2EA`) dengan tepi perforasi datar rapi. Ketiganya dapat digeser dan dirapikan.
- Seluruh judul ID/EN, nama proyek, nomor urut dan teks tombol dirender sebagai teks web. Logo berasal dari `public/assets/creative-ledger/brand/`. Jangan membuat ulang elemen ini di generator.
- Tangkapan layar referensi hanya dipakai untuk susunan objek. Bingkai pemutar, bilah video, kursor, navigasi situs contoh, dan teks contohnya tidak diperlukan.

## Permukaan dan ornamen

### 01 · Serat karton map

`folder.webp` · 1024 × 1024 px · 1:1 · tanpa transparansi

Dipakai bersama oleh semua map tertutup dan terbuka. CSS mencampur serat abu-abu dengan warna map memakai soft-light.

**Prompt**

```text
Produce a single seamless, tileable, monochrome material scan of uncoated 300 gsm archival folder cardstock. Orthographic surface sample, edge to edge, square, 1024 by 1024 pixels. Flat neutral mid gray base, sRGB #808080. Short densely pressed pulp fibers, a sparse scattering of tiny lighter flecks, matte tooth, very low contrast. Keep almost every pixel between #767676 and #8A8A8A. Even diffuse scanner light. Every edge must join its opposite seamlessly. Output only the continuous surface, perfectly flat.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Colored paper, visible folder silhouette, raised tab, opened folder, spine, center crease, edges, scallops, slot, cut marks, staples, large fibers, dust blobs, embossing, denim, canvas weave, metallic shine, gradient, high-contrast grain.
```


### 02 · Lembar ringkasan warna gading

`summary.webp` · 1024 × 1024 px · 1:1 · tanpa transparansi

Permukaan dokumen A. Situs menambahkan lubang, garis jilid, nomor arsip, cap, judul, deskripsi, dan tautan.

**Prompt**

```text
Generate one seamless repeating stock texture, a perfectly flat orthographic scanner sample of fine 100 gsm natural ivory writing paper. Warm white color target sRGB #FAF8F2, brightness variation within 3 percent. Slightly visible short off-white cotton fibers, tiny sparse warm flecks, uniform paper density throughout. Neutral diffuse white balance. Fill every pixel with the material. Reserve a calm, nearly white field everywhere for dark printed content to be overlaid later. Square 1024 by 1024, four edges perfectly tileable.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Binder holes, blue dots, margins, ruled lines, torn edges, page corners, printed layout, redactions, stamp, watermarks, yellow stains, parchment, burnt edges, stains, heavy grain, folds, wrinkles.
```


### 03 · Kartu audit hasil sage

`notes.webp` · 1024 × 1024 px · 1:1 · tanpa transparansi

Permukaan dokumen B. Strip KPI & poin hasil diisi dari CMS.

**Prompt**

```text
One seamless square material swatch of matte archival sage-green 160 gsm index card. Straight-down flatbed scan, physically dyed paper, sRGB base #DCEBE3. Even calm sage green across the whole image. Fine short light fibers visible only at close range, brightness variation below 4 percent. A clean flat dry finish, quiet enough for dark green-slate ink type to be placed over it. Fill the canvas completely. Match left and right edges, and top and bottom edges exactly. 1024 by 1024 pixels.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Rose pink, neon green, saturated emerald, ruled notepad lines, checkboxes, index markings, card outline, photo frame, corner radius, folds, curled edges, deckle, stamp, halftone dots.
```


### 04 · Kartu lampiran bukti matte

`ticket.webp` · 1024 × 1024 px · 1:1 · tanpa transparansi

Permukaan dokumen C. Bingkai perforasi lurus, galeri media, klip, dan kode lampiran diatur terpisah.

**Prompt**

```text
One seamless tile of warm archival oatmeal-cream 180 gsm attachment paper. A straight-down scanner sample of uncoated matte cotton cardstock, sRGB base #F5F2EA. Very subtle short fine fibers. Opaque, evenly lit, consistently neutral warm cream across all four corners. Preserve clean calm surface for UI screenshots to be placed over it. Seamless repeat in both directions, square 1024 by 1024.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Bright yellow butter tint, torn jagged silhouette, holes, curled strip, receipt header, thermal print, barcode, QR, handwriting, signature, currency, paperclip, stains, deep creases, hard shadows.
```


### 05 · Klip kertas

`clip.webp` · 320 × 780 px · 16:39 · transparan

Dipasang pada sisi kanan sobekan kuning. Kode memutar klip 34°. Ekspor dalam posisi tegak.

**Prompt**

```text
Exactly one narrow, classic Gem paperclip bent from one continuous slender gunmetal wire. Straight-on orthographic product cutout. Long axis perfectly vertical, outer U bend at the bottom, smaller parallel inner loop, open tip visible. Both runs are smooth and evenly spaced. Matte dark graphite metal with one soft cold highlight along the left edge, crisp uncluttered silhouette. Fit the complete object centered within 320 by 780 pixels with 4 percent clear margin on each side. Real alpha transparency outside the wire and inside every opening. Upright unrotated PNG with alpha.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Second clip, extra wire segment, broken wire, crossed loops, fused ends, binder clip, safety pin, staple, sheet of paper, cast shadow, hand, tabletop, tilt, perspective, white fringe, solid white fill, painted checkerboard, opaque gaps.
```


### 06 · Lingkar cap tinta

`seal.webp` · 768 × 768 px · 1:1 · transparan

Logo asli tetap berasal dari berkas brand yang ada. Buat pinggiran cap saja. CSS memberi kemiringan dan opasitas.

**Prompt**

```text
A single centered blank circular rubber stamp impression. Exactly two concentric thin rings of deep navy ink #182556. Outer diameter 94 percent of the square canvas, inner diameter 85 percent. Each ink line is roughly 1.4 percent of canvas width. Minute, sparse ink-transfer gaps confined to the two lines. Keep both rings perfectly circular, straight-on, unrotated. Keep the central 80 percent diameter absolutely clear. Full alpha transparency inside the center, between rings and outside the outer circle. Isolated 768 by 768 RGBA graphic.
```

**Negative prompt**

```text
No readable or invented text, letters, digits, branding, logo, signature, watermark, mockup, user interface, hands, scene, desk, surrounding objects, frame, collage, perspective, dramatic lighting, vignette or artificial 3D extrusion. Lettering, date, numbers, seal text, signature, logo, crest, stars, flags, emblem, center ornament, third circle, filled disc, gradients, rubber stamp handle, rotated oval, paper, background plate, fake checkerboard, shadow, glow, blur.
```

## Sampul proyek dari sumber asli

Pilih mode edit dan kunci lapisan sumber. Prompt tidak menjamin akurasi. Bandingkan seluruh angka dan teks dengan sumber asli. Jika ada perubahan, pakai tangkapan layar tanpa pemrosesan generatif. CMS tetap menggunakan gambar yang Anda unggah. Nama berikut hanya saran untuk aset CMS.

### 07 · Web Portofolio AI

`cover-web-portfolio.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use my supplied portfolio screenshot as the sole source. Keep the visible homepage composition, typography, image proportions and original logo unchanged. Preserve the most recognizable hero area.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude invented portfolio sections, fake code, fake awards, neon AI symbols, chatbot widgets.
```


### 08 · Anggaran Pribadi

`cover-anggaran.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use the supplied, already anonymized budgeting spreadsheet capture. Retain its existing column structure and visible dashboard area. Leave every source cell exactly as provided.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude invented balances, extra transactions, renamed worksheets, replacement charts, currency symbols that were absent from the source.
```


### 09 · SI Pajak Saya

`cover-si-pajak.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use the provided sanitized screenshot of SI Pajak Saya. Keep the exact visible navigation, forms and existing input states. Respect all intentional masking.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude additional tax forms, invented identifiers, fabricated government insignia, replacement tax figures, new confirmation messages.
```


### 10 · SIA Pendapatan UMKM

`cover-sia-umkm.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use the owner-provided accounting project screenshot or document excerpt. Preserve the exact existing revenue-cycle diagram or table as supplied. Keep all line breaks, arrows and relationships intact.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude added flowchart nodes, synthetic ledgers, customer names, transaction IDs, invented process stages, retyped amounts.
```


### 11 · Feyment Pajak AI

`cover-feyment.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use the supplied Feyment product screen verbatim. Keep its actual interface density, existing controls and visible product state. Preserve any redactions.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude new tax recommendations, fictional chatbot replies, tax IDs, invented form states, robot face, extra assistant icon.
```


### 12 · Manajemen Kost

`cover-manajemen-kost.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use the real property management screenshot with private information already removed. Preserve the visible dashboard, current status colors and original proportions.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude fictional room numbers, invented occupancy, fabricated tenant details, added rent totals, full addresses, property photography.
```


### 13 · Altcycles ERP

`cover-altcycles.webp` · 1600 × 900 px · 16:9 · CMS

Gunakan gambar asli yang sudah disamarkan sebagai referensi terkunci.

**Prompt**

```text
Prepare a 1600 by 900 landscape preview of the attached original screenshot. Treat the original pixels as a locked layer. Place it upright, centered and fully visible. Preserve aspect ratio. If necessary, letterbox the unused area with plain solid #F0F1F3 only. No redraw or generative edits within the source bounds. Leave every intentionally hidden field hidden. Use only the authorized Altcycles ERP screenshot supplied as input. Preserve the original visible modules, branding, spacing and chart shapes. Retain all masked areas as solid blocks.
```

**Negative prompt**

```text
Do not invent any pixels within the supplied interface. No text correction, translation, added captions, extension of the dashboard, replaced logo, recreated numbers, device mockup, perspective, gradients, desk, person, watermark, cropping important content or revealing masked data. Exclude fake product modules, invented report names, replacement financial figures, new charts, client identities, third-party branding.
```
