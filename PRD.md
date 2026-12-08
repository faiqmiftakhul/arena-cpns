# PRD — Arena CPNS

Tanggal: 8 Desember 2026

## Ringkasan

Arena CPNS adalah website try out SKD CPNS berbasis web yang mensimulasikan ujian CAT BKN sesuai KepmenPANRB Nomor 674 Tahun 2026. Rilis pertama (MVP) memuat 1 paket SKD lengkap: 110 soal (30 TWK, 35 TIU, 45 TKP), durasi 100 menit, skor maksimal 550, dan penilaian lulus/tidak terhadap nilai ambang batas 2026.

Produk ini meneruskan pola [Arena OSN](https://faiqmiftakhul.github.io/arena-osn/): satu alur sederhana dari halaman depan, ruang ujian, hingga halaman hasil dengan pembahasan. Arena OSN saat ini adalah aplikasi statis (React + Vite + Tailwind di GitHub Pages) yang menyimpan sesi di localStorage dan menanam bank soal di dalam bundle JavaScript.

Arena CPNS menambahkan tiga hal yang tidak ada di Arena OSN:

- **Akun pengguna** lewat login Google, sehingga riwayat dan sesi tersimpan di server dan bisa dilanjutkan dari perangkat lain.
- **Backend dan database** di VPS sendiri, sehingga kunci jawaban tidak terkirim ke browser sebelum ujian dikumpulkan.
- **Tampilan bergaya [SIDAK](https://sidak-3s6.pages.dev/)**: teal sebagai warna utama, IBM Plex Sans, dan nuansa dasbor pemerintahan yang bersih.

## Tujuan dan batasan

**Tujuan MVP**

1. Peserta bisa mengerjakan 1 paket SKD dengan aturan resmi 2026: komposisi soal, durasi, bobot nilai, dan ambang batas.
2. Peserta masuk dengan akun Google dalam satu klik, tanpa membuat kata sandi.
3. Sesi ujian tahan gangguan: refresh, tutup tab, atau koneksi putus tidak menghilangkan jawaban, dan timer tetap berjalan di server.
4. Hasil langsung keluar setelah dikumpulkan: skor per materi, status lulus ambang batas, dan pembahasan per soal.
5. Aplikasi berjalan di VPS sendiri (43.156.179.78) dengan HTTPS.

**Di luar cakupan MVP**

- Lebih dari 1 paket, paket SKB, atau paket PPPK.
- Payment gateway otomatis (QRIS/VA), langganan berulang, atau kode voucher. MVP memakai transfer manual (F9).
- Papan peringkat (F6, fase 2).
- Ambang batas kebutuhan khusus. MVP memakai ambang batas kebutuhan umum dan menampilkan kebutuhan khusus sebagai informasi saja.
- Mode durasi 130 menit untuk disabilitas sensorik netra (direncanakan di fase 2).
- Aplikasi mobile native. MVP cukup web responsif.

**Metrik keberhasilan (30 hari setelah rilis)**

| Metrik | Target |
| --- | --- |
| Tingkat penyelesaian (dikumpulkan ÷ dimulai) | ≥ 60% |
| Sesi yang hilang karena error | 0 laporan |
| Waktu verifikasi pembayaran | ≤ 1×24 jam |
| Waktu muat halaman ujian (4G) | < 2 detik |
| Uptime | ≥ 99% |

Jumlah akun tidak dijadikan target.

## Pengguna dan user stories

| Peran | Siapa | Kebutuhan utama |
| --- | --- | --- |
| Peserta | Pelamar CPNS 2026, usia 18–35 tahun, kebanyakan memakai ponsel | Latihan dengan kondisi mirip CAT BKN, tahu skor dan posisi terhadap ambang batas |
| Admin | Pemilik Arena CPNS | Mengisi dan memperbaiki bank soal, memantau peserta |

**Peserta**

- Sebagai peserta, saya ingin masuk dengan akun Google agar tidak perlu mengingat kata sandi baru.
- Sebagai peserta, saya ingin melihat aturan paket (jumlah soal, durasi, ambang batas) sebelum mulai agar tahu apa yang saya hadapi.
- Sebagai peserta, saya ingin menandai soal “ragu-ragu” dan melompat ke soal mana pun dari daftar soal, seperti di CAT BKN.
- Sebagai peserta, saya ingin sesi saya tetap tersimpan saat tab tertutup atau baterai habis, lalu melanjutkan dengan sisa waktu yang benar.
- Sebagai peserta, saya ingin melihat skor TWK, TIU, TKP dan status lulus/tidak tiap materi segera setelah mengumpulkan.
- Sebagai peserta, saya ingin membaca pembahasan tiap soal dan kunci jawabannya setelah selesai.
- Sebagai peserta, saya ingin melihat riwayat percobaan saya untuk memantau perkembangan.
- Sebagai peserta, saya ingin tahu cara membayar dan mengirim bukti transfer, lalu tahu kapan akses saya aktif.

**Admin**

- Sebagai admin, saya ingin mengimpor soal dari file JSON/CSV agar tidak mengetik 110 soal satu per satu.
- Sebagai admin, saya ingin mengedit teks, opsi, kunci, bobot TKP, gambar, dan pembahasan sebuah soal.
- Sebagai admin, saya ingin melihat jumlah peserta, percobaan, dan rata-rata skor per materi.
- Sebagai admin, saya ingin hanya akun yang saya setujui yang bisa mengerjakan try out, agar link yang tersebar tidak bisa dipakai orang lain.
- Sebagai admin, saya ingin mendaftarkan email teman sekaligus sebelum mereka login, dan menyetujui atau menolak akun yang masuk antrean.
- Sebagai admin, saya ingin mencabut akses seseorang kapan saja.
- Sebagai admin, saya ingin melihat bukti transfer yang masuk, mencocokkannya dengan mutasi rekening, lalu memverifikasi atau menolaknya dalam satu klik.

## Ketentuan SKD (KepmenPANRB 674/2026)

Paket SKD harus mengikuti Lampiran I huruf F dan Lampiran II KepmenPANRB Nomor 674 Tahun 2026 (ditetapkan 20 November 2026). Angka di bawah ini adalah aturan yang dikunci di sistem, bukan pengaturan yang bisa diubah admin per paket.

**Komposisi, bobot, dan ambang batas (kebutuhan umum)**

| Materi | Jumlah soal | Penilaian per soal | Nilai maksimal | Ambang batas |
| --- | --- | --- | --- | --- |
| TWK | 30 | Benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | Benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | Tiap opsi bernilai 1–5, kosong 0 | 225 | 166 |
| **Total** | **110** | | **550** | Ketiganya harus terpenuhi |

- **Durasi:** 100 menit untuk seluruh 110 soal dalam satu sesi. Ketentuan 130 menit berlaku bagi pelamar disabilitas sensorik netra pada kebutuhan khusus disabilitas (fase 2).
- **Status lulus:** peserta dinyatakan memenuhi ambang batas hanya bila TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166. Satu materi di bawah ambang batas berarti tidak lulus, berapa pun totalnya.
- **TKP:** kelima opsi wajib punya bobot 1 sampai 5 yang berbeda. Sistem menolak soal TKP yang bobotnya tidak lengkap.

**Ambang batas kebutuhan khusus (ditampilkan di halaman hasil sebagai informasi)**

| Jenis kebutuhan | Total SKD minimal | TIU minimal |
| --- | --- | --- |
| Lulusan cum laude dan diaspora | 311 | 85 |
| Penyandang disabilitas dan putra/putri Papua | 286 | 60 |
| Olahragawan berprestasi | Nilai terendah pelamar formasi tersebut | — |

**Kisi-kisi materi (dasar penyusunan bank soal)**

| Materi | Sub-materi |
| --- | --- |
| TWK | Nasionalisme; integritas; bela negara; empat konsensus kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika); Bahasa Indonesia |
| TIU – verbal | Silogisme; penalaran induktif; analitis |
| TIU – numerik | Berhitung; deret angka; perbandingan kuantitatif; soal cerita |
| TIU – figural | Serial; analogi; penalaran matriks |
| TKP | Pelayanan publik; jejaring kerja; sosial budaya; adaptasi TIK; profesionalisme; anti radikalisme |

Setiap soal di bank soal diberi label materi dan sub-materi. Halaman hasil memakai label ini untuk menampilkan skor per sub-materi agar peserta tahu bagian mana yang lemah. Paket MVP harus memuat semua sub-materi di tabel ini, termasuk Bahasa Indonesia pada TWK.

**Penyusunan bank soal paket SKD 1**

Soal disusun dan diperiksa oleh Claude, lalu dicicipi pemilik produk sebelum terbit.

| Materi | Sebaran per sub-materi |
| --- | --- |
| TWK (30) | Nasionalisme 6, integritas 6, bela negara 6, empat konsensus kebangsaan 6, Bahasa Indonesia 6 |
| TIU verbal (12) | Silogisme 4, penalaran induktif 4, analitis 4 |
| TIU numerik (14) | Berhitung 4, deret angka 4, perbandingan kuantitatif 3, soal cerita 3 |
| TIU figural (9) | Serial 3, analogi 3, penalaran matriks 3 |
| TKP (45) | Pelayanan publik 8, jejaring kerja 7, sosial budaya 7, adaptasi TIK 8, profesionalisme 8, anti radikalisme 7 |

- **Tingkat kesulitan:** sekitar 30% mudah, 50% sedang, 20% sulit untuk TWK dan TIU.
- **Bentuk:** semua soal pilihan ganda 5 opsi (A–E), ditulis baru, dengan pembahasan singkat yang menjelaskan alasan kunci dan mengapa opsi lain kurang tepat.
- **TKP:** setiap soal berupa situasi kerja ASN dengan 5 respons berbobot 1–5 yang berbeda. Pembahasan menjelaskan urutan bobotnya.
- **Figural:** gambar dibuat sebagai SVG oleh Claude, disimpan bersama soal.
- **Format serah terima:** satu file JSON sesuai skema impor F7, plus folder gambar SVG.

**Pemeriksaan sebelum terbit**

1. Validasi otomatis oleh importer: jumlah per materi dan sub-materi, 5 opsi, satu kunci untuk TWK/TIU, bobot TKP 1–5 lengkap dan unik.
2. Soal numerik dan deret dihitung ulang dengan skrip, bukan hanya dibaca ulang.
3. Fakta TWK (pasal UUD 1945, sila Pancasila, sejarah, kaidah KBBI/EYD) dicek ulang terhadap sumber resmi, dan sumbernya dicatat di pembahasan.
4. Pemeriksaan kedua oleh sesi Claude terpisah yang mengerjakan soal tanpa melihat kunci. Soal yang jawabannya berbeda dari kunci diperbaiki atau diganti.
5. Pemilik produk mencoba paket dari awal sampai akhir dan menandai soal yang janggal.

## Kebutuhan fungsional

Prioritas: **P0** wajib ada saat rilis, **P1** dikerjakan bila waktu cukup, **P2** fase berikutnya.

### F1. Autentikasi (P0)

- Tombol “Masuk dengan Google” memakai Google OAuth 2.0 / OpenID Connect. Hanya scope `openid email profile` yang diminta.
- Akun dibuat otomatis saat login pertama, dari nama, email, dan foto Google.
- Sesi disimpan di cookie httpOnly, Secure, SameSite=Lax, dan berlaku 30 hari.
- Halaman depan boleh dilihat tanpa login. Halaman paket, ujian, hasil, dan riwayat wajib login **dan** akun berstatus disetujui (lihat F8). Halaman admin hanya untuk peran `admin`.
- Peran `admin` diberikan lewat daftar email di variabel lingkungan `ADMIN_EMAILS`.

### F2. Halaman depan dan detail paket (P0)

- Hero singkat: nama Arena CPNS, kalimat nilai, tombol “Masuk dengan Google” atau “Mulai Try Out”.
- Kartu paket “SKD Paket 1”: 110 soal, 100 menit, komposisi TWK/TIU/TKP, ambang batas 65/80/166.
- Bila peserta punya sesi berjalan, tampil banner “Kamu punya sesi yang belum selesai” dengan tombol “Lanjutkan Sesi” (pola Arena OSN).
- Sebelum mulai, peserta melihat tata tertib dan mencentang persetujuan, lalu tombol “Mulai Sekarang”.

### F3. Ruang ujian (P0)

- **Header tetap:** nama paket, “Terjawab x/110”, timer mundur mm:ss. Timer berubah kuning dan berdenyut di bawah 5 menit, merah di bawah 1 menit.
- **Area soal:** nomor soal, label materi (TWK/TIU/TKP), teks soal dengan gambar opsional, dan 5 opsi A–E. Satu klik memilih, klik opsi lain mengganti jawaban, dan ada tombol “Hapus jawaban”.
- **Navigasi:** tombol “‹ Sebelumnya”, “Ragu-ragu”, dan “Berikutnya ›”. Pada soal terakhir tombol Berikutnya berganti menjadi “Selesai & Kumpulkan”.
- **Daftar soal:** grid nomor 1–110 dikelompokkan per materi, dengan 4 status warna: belum dijawab, terjawab, ragu-ragu, aktif. Di desktop tampil sebagai panel samping, di ponsel sebagai laci dari bawah.
- **Urutan soal:** TWK (1–30), TIU (31–65), TKP (66–110), sama seperti CAT BKN. Urutan opsi tidak diacak di MVP.
- **Simpan otomatis:** setiap perubahan jawaban atau ragu-ragu dikirim ke server (debounce 500 ms) dan disalin ke localStorage. Bila offline, perubahan diantrekan dan dikirim ulang saat koneksi kembali, dengan indikator “Tersimpan / Menyimpan / Offline”.
- **Timer otoritatif di server:** server menyimpan `started_at` dan `deadline_at`. Sisa waktu di browser dihitung dari jam server, jadi refresh atau ganti perangkat tidak menambah waktu.
- **Kumpulkan:** dialog konfirmasi menampilkan jumlah soal belum dijawab dan ragu-ragu. Saat waktu habis, server mengumpulkan otomatis. Jawaban yang masuk setelah `deadline_at` ditolak.
- **Satu sesi aktif per paket per peserta.** Membuka sesi di tab kedua memakai sesi yang sama.

### F4. Hasil dan pembahasan (P0)

- Kartu skor: TWK x/150, TIU x/175, TKP x/225, total x/550, masing-masing dengan tanda lulus/tidak terhadap ambang batas.
- Status akhir “Memenuhi Ambang Batas” atau “Belum Memenuhi”, plus selisih poin ke ambang batas untuk materi yang kurang.
- Rekap: jumlah benar, salah, dan kosong untuk TWK/TIU, serta rata-rata bobot untuk TKP.
- Skor per sub-materi dalam batang horizontal (pola Arena OSN).
- Pembahasan: daftar 110 soal dengan jawaban peserta, kunci (TWK/TIU) atau bobot tiap opsi (TKP), dan teks pembahasan. Ada filter Semua / Salah / Kosong / Ragu-ragu.
- Informasi ambang batas kebutuhan khusus ditampilkan sebagai catatan.
- Kunci dan pembahasan baru dikirim ke browser setelah sesi berstatus `submitted`.

### F5. Riwayat (P1)

- Daftar percobaan: tanggal, durasi pakai, skor per materi, total, status lulus. Klik untuk membuka hasil.
- Peserta boleh mengulang paket tanpa batas. Tiap percobaan dicatat terpisah.

### F6. Peringkat (P2, tidak masuk MVP)

Papan peringkat ditunda ke fase berikutnya. Saat dikerjakan nanti, rancangan awalnya:

- Peringkat berdasarkan percobaan pertama tiap peserta agar adil. Urutan bila total sama perlu dicek ke PermenPANRB 18/2026.
- Tampil 100 teratas dan posisi peserta sendiri. Nama boleh disamarkan lewat pengaturan profil. Hanya akun `approved` yang tampil.

### F7. Panel admin (P0 untuk impor, P1 untuk sisanya)

- **Impor soal (P0):** unggah JSON/CSV dengan validasi: jumlah per materi tepat 30/35/45, 5 opsi, satu kunci untuk TWK/TIU, bobot 1–5 lengkap untuk TKP, sub-materi valid. Pratinjau dan daftar kesalahan sebelum disimpan.
- **Editor soal (P1):** ubah teks, opsi, kunci/bobot, sub-materi, gambar, dan pembahasan. Mendukung gambar untuk soal figural.
- **Status paket (P1):** draft atau terbit. Paket yang sudah punya percobaan tidak bisa diubah kuncinya tanpa membuat versi baru.
- **Dasbor (P1):** jumlah pengguna, percobaan, tingkat penyelesaian, rata-rata skor per materi, dan soal dengan tingkat benar terendah.

### F8. Kontrol akses (P0)

Try out hanya bisa dikerjakan akun yang disetujui admin: peserta yang sudah membayar (F9) atau teman yang diberi akses gratis lewat daftar izin. Siapa pun bisa login dengan Google, tetapi hanya akun berstatus **Disetujui** yang bisa membuka paket, ruang ujian, hasil, dan riwayat. Bila link tersebar, orang lain hanya sampai di halaman pembayaran dan menunggu persetujuan.

**Alur peserta**

1. Peserta membuka link dan login dengan Google.
2. Bila emailnya sudah ada di daftar izin (`allowed_emails`), status akun langsung **Disetujui** dan peserta masuk ke beranda.
3. Bila belum, akun dibuat dengan status **Menunggu**, dan peserta diarahkan ke `/menunggu`. Halaman ini menampilkan instruksi pembayaran dan form konfirmasi transfer (F9), email yang dipakai login, dan tombol keluar untuk ganti akun.
4. Setelah admin memverifikasi pembayaran atau menyetujui langsung, peserta cukup memuat ulang halaman untuk masuk.
5. Akun **Diblokir** atau yang aksesnya kedaluwarsa melihat pesan “Akses kamu tidak aktif. Hubungi admin.”

**Status akun**

| Status | Arti | Bisa mengerjakan try out |
| --- | --- | --- |
| `pending` | Sudah login, belum disetujui | Tidak |
| `approved` | Disetujui admin atau email ada di daftar izin | Ya, sampai `access_expires_at` bila diisi |
| `blocked` | Ditolak atau dicabut admin | Tidak |

Akun di `ADMIN_EMAILS` selalu `approved` dan tidak bisa diblokir dari panel.

**Panel admin: Pengguna (`/admin/pengguna`)**

- **Tambah email massal:** tempel banyak email (satu per baris atau dipisah koma), dengan tanggal kedaluwarsa opsional. Email yang belum pernah login disimpan di `allowed_emails` dan otomatis disetujui saat login pertama. Email yang sudah punya akun langsung berubah menjadi `approved`.
- **Tab Menunggu:** daftar akun `pending` (nama, email, foto, waktu login pertama) dengan tombol **Setujui** dan **Tolak**, satu per satu atau sekaligus. Jumlah antrean tampil sebagai badge di menu admin.
- **Tab Semua pengguna:** pencarian nama/email, filter status, kolom jumlah percobaan dan login terakhir. Aksi: setujui, blokir (cabut akses), ubah tanggal kedaluwarsa, hapus email dari daftar izin.
- **Sakelar “Terima pendaftaran baru”:** bila dimatikan, akun yang emailnya tidak ada di daftar izin langsung ditolak saat login dan tidak masuk antrean. Berguna bila link sudah terlanjur tersebar luas.
- Pencabutan akses berlaku seketika. Sesi ujian yang sedang berjalan milik akun yang diblokir dihentikan dan tidak dinilai.
- **Log aktivitas (P1):** siapa menyetujui atau memblokir siapa, dan kapan.

**Aturan teknis**

- Izin diperiksa di server pada setiap halaman dan API yang dilindungi, lewat satu middleware. Menyembunyikan tombol di UI tidak dianggap sebagai kontrol akses.
- Status akun dibaca dari database pada tiap permintaan (bukan hanya disimpan di cookie sesi), sehingga pencabutan langsung berlaku tanpa menunggu sesi habis.
- Pencocokan email tidak membedakan huruf besar/kecil dan memakai email terverifikasi dari Google (`email_verified = true`).

### F9. Pembayaran manual via transfer (P0)

Try out berbayar. Di MVP pembayaran dilakukan lewat transfer bank/e-wallet manual dan diverifikasi admin. Payment gateway otomatis menyusul di fase berikutnya.

**Alur peserta**

1. Peserta login, lalu berstatus **Menunggu** (F8) dan masuk ke `/menunggu`.
2. Halaman menampilkan harga, **nominal transfer = harga + kode unik 3 digit** (misal Rp50.123) agar transfer mudah dicocokkan, daftar rekening/e-wallet tujuan, dan batas waktu bayar 24 jam.
3. Setelah transfer, peserta mengisi form konfirmasi: nama pemilik rekening pengirim, bank/e-wallet asal, tanggal transfer, dan unggah foto bukti transfer (JPG/PNG/WebP, maks. 2 MB).
4. Status halaman berubah menjadi “Pembayaran sedang diverifikasi” dengan perkiraan waktu verifikasi (misal maks. 1×24 jam).
5. Tersedia tombol “Hubungi admin via WhatsApp” dengan pesan terisi otomatis (email dan nominal) untuk percepatan.
6. Bila ditolak (nominal tidak cocok atau bukti tidak valid), peserta melihat alasannya dan bisa mengirim konfirmasi ulang.

**Panel admin: Pembayaran (`/admin/pembayaran`)**

- Daftar konfirmasi masuk: email, nama pengirim, bank, nominal yang seharusnya, tanggal, dan pratinjau bukti transfer.
- Admin mencocokkan dengan mutasi rekening, lalu klik **Verifikasi** (akun otomatis `approved`, masa akses dimulai) atau **Tolak** (wajib isi alasan).
- Akses gratis untuk teman tetap lewat daftar izin di F8, tanpa melewati pembayaran.
- Rekap: jumlah pembayaran terverifikasi dan total pemasukan per bulan.

**Pengaturan (`/admin/pengaturan`)**

- Harga paket, daftar rekening/e-wallet tujuan (nama bank, nomor, atas nama), nomor WhatsApp admin, masa akses setelah verifikasi (dalam hari), dan batas waktu bayar.

**Aturan teknis**

- Kode unik dibuat server saat konfirmasi pertama dan dijaga tidak bentrok dengan tagihan lain yang belum dibayar.
- File bukti transfer disimpan di volume VPS di luar folder publik, hanya bisa dibuka admin lewat URL terautentikasi. File dikompresi saat diunggah.
- Halaman **Syarat & Ketentuan** memuat harga, masa akses, dan kebijakan pengembalian dana. Halaman **Kebijakan Privasi** menyebut data bukti transfer yang disimpan dan berapa lama.

## Desain dan UI

Tampilan mengambil token warna dan tipografi dari [SIDAK](https://sidak-3s6.pages.dev/) (dibaca dari CSS-nya), sedangkan struktur halaman dan pola interaksi mengikuti Arena OSN. Hasilnya bernuansa dasbor pemerintahan yang tenang, cocok untuk ujian 100 menit.

**Token warna**

| Token | Hex | Dipakai untuk |
| --- | --- | --- |
| `brand` | #0E7490 | Tombol utama, header ruang ujian, nomor soal aktif, theme-color |
| `brand-hover` | #155E75 | Hover/aktif tombol utama |
| `brand-tint` | #E0F2F7 | Latar opsi terpilih, chip materi |
| `bg` | #F6F8FA | Latar halaman |
| `card` | #FFFFFF | Kartu soal, panel |
| `ink` | #1E293B | Teks utama |
| `grey` / `slate` | #475569 / #64748B | Teks sekunder, label |
| `line` | #E2E8F0 | Garis dan border |
| `green` / `greens` | #148F63 / #ECFDF5 | Status terjawab, lulus ambang batas |
| `diamati` / `diamati-bg` | #A16207 / #FEF9C3 | Status ragu-ragu, timer < 5 menit |
| `danger` / `danger-bg` | #DC2626 / #FEF2F2 | Tidak lulus, timer < 1 menit, error |
| Mode gelap: header | #0F2E38 | theme-color mode gelap (P2) |

**Tipografi dan bentuk**

- Font: IBM Plex Sans untuk teks, IBM Plex Mono untuk timer dan angka skor (tabular).
- Skala: 13, 14, 16, 20, 24 px. Teks soal minimal 16 px agar nyaman dibaca di ponsel.
- Radius: 8 px tombol, 10 px input/opsi, 14 px kartu. Bayangan halus `0 1px 2px rgba(15,23,42,.06)`.
- Spasi kelipatan 4 px. Transisi 140–220 ms.

**Halaman**

| Halaman | Rute | Isi utama |
| --- | --- | --- |
| Beranda | `/` | Hero, kartu paket, banner lanjutkan sesi |
| Detail paket | `/paket/skd-1` | Aturan, komposisi, tata tertib, tombol mulai |
| Ruang ujian | `/ujian/:sesiId` | Header timer, soal, opsi, navigasi, daftar soal |
| Hasil | `/hasil/:sesiId` | Kartu skor, status ambang batas, sub-materi, pembahasan |
| Riwayat | `/riwayat` | Daftar percobaan |
| Menunggu / pembayaran | `/menunggu` | Harga, nominal + kode unik, rekening tujuan, form konfirmasi dan unggah bukti, status verifikasi |
| Syarat & Ketentuan, Kebijakan Privasi | `/syarat`, `/privasi` | Harga, masa akses, pengembalian dana, data yang disimpan |
| Admin | `/admin/*` | Impor/editor soal, pengguna dan izin akses, pembayaran, pengaturan, dasbor |

**Aksesibilitas dan responsif**

- Target utama ponsel lebar 360 px. Daftar soal jadi laci bawah, tombol navigasi menempel di bawah layar.
- Area sentuh minimal 44 × 44 px. Kontras teks minimal 4,5:1 (#1E293B di atas #FFFFFF memenuhi).
- Status daftar soal dibedakan dengan warna dan ikon/pola, tidak hanya warna.
- Opsi jawaban bisa dipilih dengan keyboard (A–E, panah kiri/kanan untuk navigasi).

## Arsitektur teknis

Arena CPNS adalah satu aplikasi Next.js (UI dan API dalam satu container) dengan database PostgreSQL, di belakang Caddy, semuanya di satu VPS. Browser hanya menerima soal dan opsi. Kunci jawaban, bobot TKP, dan penghitungan skor tetap di server.

```mermaid
flowchart LR
    B["Browser<br/>Peserta & admin<br/>Ponsel & desktop"] -- HTTPS --> C
    subgraph VPS["VPS Ubuntu 43.156.179.78 · Docker Compose"]
        C["Caddy<br/>HTTPS otomatis<br/>Header keamanan"] --> A["Next.js app<br/>UI + API + better-auth<br/>Hitung skor di server"]
        A --> P[("PostgreSQL<br/>Soal, sesi, jawaban, skor")]
    end
    A -- OAuth 2.0 --> G["Google OAuth<br/>Login akun Google"]
```

Semua lalu lintas masuk lewat Caddy di port 443. Postgres hanya bisa diakses dari jaringan Docker internal, dan Google hanya dihubungi saat login.

**Stack**

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Web dan API | Next.js 16 (App Router, TypeScript, output standalone) + Tailwind CSS 4 | Satu repo dan satu container. Kode baru, terpisah dari Arena OSN (hanya pola UX-nya yang diadopsi). |
| Login | better-auth dengan provider Google, sesi di database | Hook saat akun dibuat dan saat login memudahkan daftar izin, status akun, dan admin otomatis |
| Database | PostgreSQL 17 + Drizzle ORM | Relasional, transaksi aman untuk simpan jawaban. Drizzle ringan (tanpa engine biner) sehingga cocok untuk RAM 2 GB; migrasi SQL dijalankan otomatis saat server mulai |
| Reverse proxy | Caddy 2 | HTTPS Let’s Encrypt otomatis tanpa konfigurasi certbot |
| Runtime | Docker Compose | Deploy ulang satu perintah, mudah dipindah ke VPS lain |

**Model data**

| Tabel | Kolom utama | Catatan |
| --- | --- | --- |
| `users` | id, google_sub, email, name, avatar_url, role, status, access_expires_at, approved_by, approved_at, last_login_at, created_at | role: `peserta` atau `admin`; status: `pending`, `approved`, `blocked` |
| `allowed_emails` | email, access_expires_at, added_by, created_at | Email yang disetujui sebelum login pertama |
| `payments` | id, user_id, amount, unique_code, total_due, sender_name, sender_bank, transfer_date, proof_path, status, reject_reason, verified_by, verified_at, created_at | status: `submitted`, `verified`, `rejected` |
| `settings` | key, value | `accept_new_signups`, `price`, `bank_accounts`, `admin_whatsapp`, `access_days`, `payment_deadline_hours` |
| `access_logs` (P1) | id, admin_id, user_id, action, created_at | Jejak setujui/blokir |
| `packages` | id, slug, title, type, duration_min, status, version | MVP: 1 baris `skd-1`, type `SKD`, 100 menit |
| `questions` | id, package_id, number, subtest, subtopic, body, image_url, explanation | number 1–110; subtest `TWK`/`TIU`/`TKP` |
| `options` | id, question_id, label, body, image_url, is_correct, score | label A–E. TWK/TIU memakai is_correct, TKP memakai score 1–5 |
| `attempts` | id, user_id, package_id, status, started_at, deadline_at, submitted_at, score_twk, score_tiu, score_tkp, total, passed | status: `in_progress`, `submitted`, `expired` |
| `answers` | attempt_id, question_id, option_id, flagged, updated_at | Kunci gabungan (attempt_id, question_id), option_id boleh kosong |
| `accounts`, `sessions`, `verifications` | Tabel bawaan better-auth | |

**Penilaian (dihitung server saat kumpul)**

- TWK dan TIU: jumlah opsi `is_correct` yang dipilih × 5.
- TKP: jumlah `score` opsi yang dipilih. Soal kosong bernilai 0.
- `passed` = TWK ≥ 65 dan TIU ≥ 80 dan TKP ≥ 166.
- Sesi `in_progress` yang lewat `deadline_at` dikumpulkan otomatis saat diakses berikutnya, dan oleh job berkala tiap menit.

**API dan aksi server**

Halaman dirender di server langsung dari database, jadi hanya operasi yang dipanggil dari browser yang menjadi endpoint HTTP. Operasi admin memakai Server Actions Next.js yang memeriksa peran admin di setiap panggilan.

| Metode dan path | Fungsi |
| --- | --- |
| `/api/auth/*` | Login dan logout Google (better-auth) |
| `POST /api/attempts` | Mulai sesi `{ slug }`, atau kembalikan sesi berjalan bila sudah ada |
| `PUT /api/attempts/:id/answers` | Simpan beberapa jawaban sekaligus `{ answers: [{ questionId, optionId \| null, flagged }] }`, membalas `serverNow`. 409 bila sesi sudah ditutup |
| `POST /api/attempts/:id/submit` | Kumpulkan dan hitung skor |
| `GET /api/img/:slug/:file` | Gambar soal, hanya untuk akun `approved` |
| `POST /api/payment/confirm` | Kirim konfirmasi transfer dan unggah bukti (multipart; jenis file diperiksa dari isinya) |
| `GET /api/admin/payments/:id/proof` | Tampilkan file bukti transfer (admin) |

| Server Action (admin) | Fungsi |
| --- | --- |
| `addAllowedEmails`, `removeAllowedEmail` | Kelola daftar email izin, termasuk tambah massal |
| `updateUsers`, `setUserExpiry` | Setujui, blokir, atau ubah masa akses satu atau banyak akun |
| `toggleSignups` | Sakelar pendaftaran baru |
| `verifyPaymentAction`, `rejectPaymentAction` | Verifikasi atau tolak pembayaran beserta alasan |
| `saveSettingsAction` | Ubah harga, rekening, WhatsApp, masa akses, batas waktu bayar |
| `importPackageAction`, `setPackageStatus` | Impor dan validasi paket soal JSON, terbitkan atau sembunyikan |

Status akun dibaca ulang dari database di setiap halaman dan endpoint, sehingga blokir dan kedaluwarsa berlaku seketika. Halaman dan endpoint peserta menolak akun selain `approved` (halaman dialihkan ke `/menunggu`, API membalas 403); halaman `/admin` dan endpoint admin mewajibkan peran `admin`.

## Deployment, keamanan, dan kebutuhan non-fungsional

Aplikasi dijalankan dengan Docker Compose di VPS Ubuntu milik pemilik produk, beralamat di **https://arenacpns.web.id**. Domain diperlukan karena Google OAuth tidak menerima alamat IP sebagai redirect URI.

**Server**

| Item | Nilai |
| --- | --- |
| Domain | `arenacpns.web.id` |
| IP publik | 43.156.179.78 |
| User SSH | `ubuntu` |
| CPU / RAM / disk | 2 core / 2 GB / 40 GB |
| Aplikasi lain di VPS | Tidak ada |

**Langkah deployment**

1. Arahkan record DNS A `arenacpns.web.id` (dan `www`, dialihkan ke domain utama) ke 43.156.179.78.
2. Siapkan server: update Ubuntu, pasang Docker dan Docker Compose, aktifkan UFW (buka hanya 22, 80, 443), dan login SSH hanya dengan kunci.
3. Buat OAuth Client di Google Cloud Console (tipe Web application). Authorized JavaScript origin: `https://arenacpns.web.id`. Authorized redirect URI: `https://arenacpns.web.id/api/auth/callback/google`. Isi OAuth consent screen (nama aplikasi, logo, kebijakan privasi).
4. Clone repo ke `/opt/arena-cpns`, salin `.env.example` menjadi `.env`, lalu isi `APP_URL`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, dan `POSTGRES_PASSWORD`. File `.env` hanya ada di VPS.
5. Jalankan `docker compose up -d --build`. Caddy mengambil sertifikat HTTPS Let’s Encrypt otomatis. Saat app pertama kali jalan, migrasi database dijalankan dan paket `skd-1` diimpor dari folder `content/` secara otomatis.
6. Login dengan email admin, lalu isi harga, rekening, dan WhatsApp di `/admin/pengaturan`.
7. Pasang backup harian `deploy/backup.sh` lewat cron (database dan bukti transfer, simpan 14 hari) dan salin ke penyimpanan di luar VPS.

Pembaruan berikutnya: `git pull` lalu `docker compose up -d --build`, atau GitHub Actions yang SSH ke VPS (P1).

**Keamanan**

- Kunci jawaban, bobot TKP, dan pembahasan tidak pernah dikirim ke browser sebelum sesi dikumpulkan. Skor dihitung di server.
- Server memvalidasi setiap jawaban: sesi milik pengguna, status `in_progress`, dan waktu sebelum `deadline_at`.
- Rahasia OAuth dan database hanya ada di `.env` di server. File itu tidak masuk git.
- Rate limit untuk API login dan simpan jawaban. Header keamanan (HSTS, CSP, X-Frame-Options) dipasang di Caddy.
- Postgres tidak dibuka ke internet, hanya bisa diakses dari jaringan Docker internal.
- Halaman kebijakan privasi menjelaskan data Google yang disimpan (nama, email, foto) dan cara menghapus akun.

**Kebutuhan non-fungsional**

| Aspek | Target |
| --- | --- |
| Kapasitas | 300 peserta mengerjakan bersamaan tanpa error |
| Latensi simpan jawaban | p95 < 300 ms |
| Muat ruang ujian | < 2 detik di 4G, bundle JS awal < 250 KB gzip |
| Ketersediaan | ≥ 99% per bulan |
| Pemulihan | Backup harian, pemulihan < 1 jam |
| Browser | Chrome, Safari, Firefox, Edge versi 2 tahun terakhir; Android 9+ |
| Bahasa antarmuka | Bahasa Indonesia |
| Zona waktu tampilan | WIB (Asia/Jakarta), disimpan dalam UTC |

**Penyesuaian untuk VPS 2 core / 2 GB RAM / 40 GB**

Spesifikasi ini cukup untuk lingkaran teman dan target 300 peserta bersamaan, asalkan memori dijaga:

- Tambahkan swap file 2 GB sebagai cadangan saat build atau lonjakan.
- Build image Next.js dengan output `standalone` agar container aplikasi berjalan di bawah ±300 MB RAM. Bila build di VPS terlalu berat, build image di GitHub Actions lalu tarik ke VPS.
- Batasi memori per container di Docker Compose: aplikasi 768 MB, PostgreSQL 512 MB (`shared_buffers` 128 MB, `max_connections` 50), Caddy 128 MB.
- Rotasi log Docker (`max-size` 10 MB, `max-file` 3) dan `docker image prune` mingguan agar disk 40 GB tidak penuh. Backup database disimpan 14 hari di VPS dan disalin ke luar.
- Gambar soal (figural) disimpan sebagai SVG atau WebP kecil agar ringan.

## Rencana rilis, risiko, dan pertanyaan terbuka

**Tahapan** (perkiraan untuk 1 pengembang)

1. **Fondasi (minggu 1):** repo, Docker Compose, skema database, login Google, kontrol akses (status akun, daftar izin, halaman menunggu, panel pengguna), deploy awal ke VPS di `arenacpns.web.id` dengan HTTPS. Penyusunan bank soal oleh Claude dimulai paralel.
2. **Ruang ujian (minggu 2):** halaman paket, mulai sesi, soal, navigasi, ragu-ragu, simpan otomatis, timer server, kumpul otomatis.
3. **Hasil, pembayaran, dan admin (minggu 3):** penilaian, halaman hasil dan pembahasan, alur pembayaran manual (halaman bayar, unggah bukti, verifikasi admin, pengaturan), halaman Syarat & Ketentuan dan Privasi, impor soal JSON/CSV, isi paket SKD 1 (110 soal).
4. **Uji dan rilis (minggu 4):** uji beban 300 pengguna, uji di ponsel, uji coba tertutup 10–20 peserta, perbaikan, rilis publik.
5. **Fase 2:** papan peringkat, payment gateway otomatis (QRIS/VA), editor soal, mode 130 menit, paket tambahan, mode gelap.

**Risiko**

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Soal susunan AI memuat fakta keliru (TWK) atau kunci salah (TIU) | Peserta belajar hal yang salah | Pemeriksaan berlapis (lihat Penyusunan bank soal), pemilik produk mencicipi sebagian soal, tombol “Laporkan soal” di pembahasan (P1) |
| Soal disalin dari bimbel lain | Masalah hak cipta | Semua soal ditulis baru, bukan salinan soal bimbel atau soal resmi BKN |
| Memori VPS 2 GB habis saat lonjakan atau build | Aplikasi mati | Swap 2 GB, batas memori per container, build di GitHub Actions bila perlu |
| Lonjakan peserta menjelang SKD | Server lambat | Uji beban, cache halaman statis, siap naikkan spesifikasi VPS |
| Peserta mengakses soal lewat API tanpa bayar | Pemasukan hilang, soal bocor | Middleware status akun di setiap API, kunci jawaban hanya di server |
| Bukti transfer palsu atau hasil edit | Akses diberikan tanpa pembayaran | Verifikasi selalu dicocokkan dengan mutasi rekening, bukan hanya dari foto bukti; kode unik memudahkan pencocokan |
| Verifikasi manual lambat saat ramai | Peserta kecewa, minta refund | Target ≤ 1×24 jam, notifikasi jumlah antrean di panel admin, rencana payment gateway di fase 2 |
| Link try out tersebar ke luar lingkaran teman | Soal bocor, server terbebani | Kontrol akses F8: hanya akun disetujui yang bisa masuk; matikan pendaftaran baru bila perlu |
| VPS rusak atau data hilang | Riwayat peserta hilang | Backup harian di luar VPS, uji pemulihan sebelum rilis |

**Pertanyaan terbuka**

- [x] Domain: `arenacpns.web.id`.
- [x] Penyusun dan pemeriksa soal paket SKD 1: Claude (lihat Penyusunan bank soal).
- [x] VPS: 2 core, 2 GB RAM, 40 GB disk, tidak menjalankan aplikasi lain.
- [x] Papan peringkat: tidak masuk MVP, ditunda ke fase 2.
- [x] Model bisnis: berbayar, MVP dengan transfer manual (F9).
- [x] Arena CPNS tidak berbagi kode atau akun dengan Arena OSN.
- [ ] Berapa harga paket SKD 1?
- [ ] Rekening/e-wallet tujuan transfer dan nomor WhatsApp admin.
- [ ] Berapa lama masa akses setelah pembayaran diverifikasi (misal 30 hari, atau sampai tanggal SKD)?
- [ ] Kebijakan pengembalian dana (refund).
