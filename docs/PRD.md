# Product Requirements Document (PRD): RekaRuang

| Atribut | Detail |
|---|---|
| **Nama Produk** | RekaRuang — 3D Room & Workspace Configurator |
| **Versi Dokumen** | 1.0 (MVP Baseline — Audited) |
| **Status** | Siap untuk Desain Sistem & Implementasi |
| **Tanggal** | 30 November 2026 |
| **Model Akses & Lisensi** | 100% Gratis & *Open-Source* (MIT License) |
| **Hak Cipta** | Copyright (c) 2026 Hizbullah Hasan Ibrahim |

---

## 1. Ringkasan Eksekutif & Visi Produk

**RekaRuang** adalah aplikasi web *open-source* berbasis 3D yang dirancang *desktop-first* untuk membantu pekerja jarak jauh (*remote worker*) dan *WFH enthusiast* merancang, menguji tata letak, serta mensimulasikan pencahayaan ruang kerja pribadi di rumah secara cepat tanpa perlu registrasi akun maupun perangkat keras grafis berat.

Berbeda dari perangkat lunak pemodelan 3D profesional yang rumit atau katalog toko furnitur yang terkunci pada satu merek, RekaRuang mengombinasikan **aset parametrik prosedural** (ukuran barang dapat disesuaikan persis dengan barang asli pengguna), gaya visual **clean stylized / architectural matte** yang ringan di laptop standar, serta **simulasi pencahayaan Siang/Malam** langsung di browser dengan penyimpanan *local-first*.

---

## 2. Tujuan, Non-Tujuan, & Metrik Keberhasilan

### Tujuan Utama (Goals)
1. **Akses Tanpa Hambatan:** Pengguna dapat mulai menata ruang kerja dalam waktu kurang dari 15 detik sejak membuka halaman tanpa membuat akun.
2. **Akurasi Dimensi Ruang & Barang:** Memastikan pengguna dapat memverifikasi kecocokan ukuran furnitur dan ruang gerak secara proporsional sebelum membeli atau memindahkan barang fisik.
3. **Evaluasi Pencahayaan Kerja:** Memberikan visualisasi realistis namun ringan terhadap arah cahaya jendela (siang) serta pendar lampu meja dan monitor (malam).
4. **Fondasi Jangka Panjang (*Scalable*):** Menyediakan arsitektur skema data berversi dan registri aset parametrik modular agar mudah dikembangkan secara terbuka oleh komunitas *open-source*.

### Non-Tujuan (Non-Goals di MVP)
* Bukan alat CAD arsitektur sipil atau pembuat gambar kerja konstruksi (tidak menghitung struktur bangunan/instalasi listrik).
* Bukan platform *e-commerce*, afiliasi produk, atau jejaring sosial berbasis akun *cloud*.
* Bukan mesin *rendering* fotorealistis berbasis *ray-tracing* berat.

### Metrik Keberhasilan (Zero-Telemetry / Community-Driven)
Karena RekaRuang menerapkan privasi *zero-telemetry* (tanpa pelacakan perilaku pengguna di dalam aplikasi), keberhasilan MVP diukur melalui metrik kualitas teknis, uji kegunaan (*usability testing*), dan adopsi *open-source*:
* **Performa Rendering:** Stabil pada minimal **30 FPS** di laptop standar tanpa GPU *dedicated* (misal Intel Iris Xe / Apple M1 dasar) untuk ruangan berisi 30 objek dan simulasi cahaya aktif.
* **Kecepatan Muat Awal:** *Time to Interactive* (TTI) kanvas 3D maksimal **3 detik** pada koneksi standar.
* **Tingkat Keberhasilan Uji Pengguna:** Minimal 85% partisipan non-3D berhasil membuat ruang, mengubah ukuran meja dan monitor, menguji mode Siang/Malam, dan mengekspor PNG dalam waktu kurang dari 10 menit tanpa bantuan.
* **Keandalan Portabilitas:** 100% file `.json` valid lulus uji ekspor-impor bolak-balik (*round-trip integrity*) tanpa pergeseran koordinat atau kehilangan parameter.

---

## 3. Profil Pengguna Utama (Personas)

### Persona 1: Nadia (27) — *Remote Worker* (*The Practical Space Planner*)
* **Latar Belakang:** *Product Designer* yang bekerja *full-remote* dari rumah. Ingin menata ulang sudut kamar berbentuk *L-Shape* menjadi ruang kerja ergonomis sebelum membeli meja baru dan monitor eksternal.
* **Perangkat & Kebiasaan:** Laptop kerja standar (tanpa GPU *dedicated*) dengan *mouse* di browser desktop. Tidak menguasai perangkat lunak 3D seperti Blender atau SketchUp.
* **Masalah Utama:** Sulit membayangkan apakah meja lebar 140 cm menyisakan ruang mundur kursi yang cukup, serta khawatir layar monitor silau oleh cahaya jendela pada siang hari.
* **Tujuan di RekaRuang:** Menguji tata letak dengan ukuran ruang dan barang secara akurat, mengecek jatuhnya cahaya jendela dan lampu meja, lalu langsung menyimpan hasilnya secara lokal tanpa daftar akun.

### Persona 2: Raka (31) — *WFH & Desk Setup Enthusiast* (*The Iterative Tweaker*)
* **Latar Belakang:** *Software Engineer* yang rutin memperbarui *desk setup* (*standing desk*, *dual monitor*, rak dinding, lampu meja, dan *monitor lightbar*). Aktif berdiskusi di komunitas *desk setup* dan menggemari perangkat lunak *open-source*.
* **Perangkat & Kebiasaan:** PC desktop atau MacBook terhubung ke monitor besar; terbiasa memakai navigasi *mouse* dan *shortcut keyboard*.
* **Masalah Utama:** Ingin membandingkan kombinasi warna material (*oak* vs. hitam *matte*) dan nuansa kerja siang/malam tanpa terkunci di aplikasi berbayar atau platform *cloud* tertutup.
* **Tujuan di RekaRuang:** Menyimpan beberapa iterasi desain dalam file lokal `.json`, menguji pencahayaan malam, dan mengekspor gambar PNG bersih untuk dibagikan ke komunitas.

---

## 4. Pengelompokan Ruang Lingkup Fitur (MoSCoW)

### A. Wajib (Must-Have MVP — Maksimal 5 Fitur)
1. **Generator Ruangan Preset & Bukaan (Pintu/Jendela):** Pemilihan bentuk *Persegi Panjang* atau *L-Shape* (dengan 4 opsi posisi sudut potong), pengaturan dimensi tiap sisi dan tinggi dinding (`cm`), penempatan pintu/jendela pada segmen dinding, serta material dinding/lantai *matte*.
   * *Alasan:* Menjadi fondasi spasial yang akurat terhadap ruang nyata dan titik masuk cahaya alami.
2. **Katalog Aset WFH Parametrik & Material *Matte*:** Koleksi 12 aset kerja inti berbasis geometri prosedural sehingga perubahan ukuran tetap proporsional (kaki meja atau bingkai monitor tidak melar), lengkap dengan pilihan warna dan tekstur *clean stylized matte*.
   * *Alasan:* Menjawab kebutuhan validasi ukuran barang asli dengan beban GPU sangat rendah.
3. **Interaksi Kanvas 3D *Desktop-First* & *Undo/Redo*:** Kontrol kamera (orbit, *pan*, *zoom*), transformasi objek (geser, putar, duplikat, hapus), *snapping* otomatis ke lantai/dinding/permukaan meja, pengikatan induk-anak (barang di atas meja ikut bergerak bersama meja), *shortcut keyboard*, serta *Undo/Redo* hingga 50 langkah.
   * *Alasan:* Menjamin kenyamanan dan presisi tata letak bagi pengguna non-3D di desktop.
4. **Simulasi Pencahayaan & Mode Siang/Malam:** Mode Siang dengan pengaturan arah dan elevasi matahari yang masuk melalui bukaan jendela (*soft shadows*), serta Mode Malam dengan sakelar dan intensitas cahaya pada lampu meja, *lightbar*, lampu lantai, dan pendar layar monitor.
   * *Alasan:* Fitur pembeda utama MVP untuk menilai potensi silau siang hari dan estetika pencahayaan malam.
5. **Penyimpanan Lokal Otomatis, File `.json` Berversi, & Ekspor PNG:** Akses instan tanpa login menggunakan IndexedDB (*auto-save*), ekspor/impor berkas proyek `.json` bervalidasi skema dengan `schema_version`, serta ekspor tangkapan layar PNG bersih tanpa elemen UI.
   * *Alasan:* Menghilangkan hambatan registrasi, menjaga kompatibilitas file jangka panjang, dan menyediakan keluaran nyata untuk arsip atau dibagikan.

### B. Bagus Kalau Ada (Should-Have — Rilis v1.1)
* **Indikator Jarak *Real-Time* (*Dimension Guides*):** Garis ukur dinamis antara objek terpilih dengan dinding atau objek terdekat.
* **Preset Sudut Kamera Cepat:** Tombol pintas tampilan *Top-Down* (denah 2D semu), *Eye-Level* (posisi duduk), dan *Isometric*.
* **Peringatan Tabrakan & Zona Ruang Gerak Kursi:** Sorotan visual halus jika objek saling bertabrakan atau ruang mundur kursi kurang dari 80 cm.
* **Dukungan Dwi-Bahasa Penuh (ID/EN) & Konversi Satuan (`cm`/`inch`):** Memperluas adopsi global dengan memanfaatkan struktur *i18n* yang disiapkan sejak MVP.
* **Aksesoris Estetika Tambahan:** Tanaman hias, *pegboard*, *desk mat*, *speaker*, dan *monitor arm*.

### C. Nanti Dulu (Out-of-Scope — Fase Jangka Panjang)
* *Custom Floorplan Editor* bebas berbasis gambar dinding poligon 2D ke 3D.
* Akun pengguna, sinkronisasi *cloud*, dan galeri komunitas publik.
* *Rendering* fotorealistis / *ray-tracing* serta tekstur PBR berat.
* Editor penuh pada layar sentuh *smartphone*/tablet dan fitur *Augmented Reality* (AR).
* Impor model 3D eksternal (`.GLB`/`.GLTF`) dan sistem plugin pihak ketiga.
* Kalkulator anggaran, daftar belanja, dan integrasi tautan afiliasi merek.

---

## 5. User Stories & Kriteria Penerimaan (Acceptance Criteria)

| ID | User Story | Kriteria Penerimaan (Acceptance Criteria) |
|---|---|---|
| **US-01** | **Sebagai** Remote Worker, **saya ingin** memilih *preset* bentuk ruangan (Persegi Panjang atau *L-Shape*) lalu mengubah panjang, lebar, tinggi dinding, serta posisi pintu dan jendela, **supaya** denah 3D benar-benar sesuai dengan kondisi ruang kerja saya di rumah. | Pengguna dapat memilih preset `rectangle` atau `l_shape` (4 orientasi sudut potong); dimensi valid pada rentang 180-800 cm (tinggi 220-400 cm); pintu/jendela otomatis memotong visual dinding dan divalidasi tidak saling tumpang tindih atau keluar sudut dinding (margin minimal 15 cm). |
| **US-02** | **Sebagai** Remote Worker, **saya ingin** mengubah dimensi furnitur dan perangkat kerja (seperti lebar/kedalaman meja dan ukuran inci monitor) secara proporsional tanpa merusak bentuk aslinya, **supaya** saya bisa memastikan barang yang sudah saya miliki atau akan saya beli muat secara akurat. | Geometri dibangkitkan ulang secara prosedural saat parameter diubah (ketebalan papan meja, penampang kaki meja, dan *bezel* monitor tetap konstan); nilai masukan dibatasi sesuai `param_schema` tiap aset; perubahan dimensi meja otomatis menyesuaikan posisi objek di atasnya. |
| **US-03** | **Sebagai** WFH Enthusiast, **saya ingin** mengganti warna dan tekstur material bergaya *matte* minimalis pada dinding, lantai, meja, dan aksesoris, **supaya** saya dapat menguji keserasian palet warna *workspace* sebelum membelinya. | Setiap bagian material objek (*surface slot*, misal `top` dan `legs`) dapat diubah secara independen dari palet *matte* terkurasi; perubahan tampil seketika di kanvas 3D tanpa menurunkan FPS. |
| **US-04** | **Sebagai** pengguna browser desktop dengan laptop standar, **saya ingin** memutar kamera, menggeser, memutar objek, dan melakukan *undo/redo* menggunakan *mouse* dan *shortcut keyboard* secara mulus, **supaya** proses menata ruangan terasa cepat dan tidak lag. | Mendukung orbit (klik kiri seret di area kosong), *pan* (klik kanan seret / *Shift* + seret), *zoom* (*scroll*), *snap* 15 derajat / 90 derajat untuk rotasi (`R`), hapus (`Delete`/`Backspace`), duplikat (`Ctrl/Cmd+D`), serta `Ctrl/Cmd+Z` dan `Ctrl/Cmd+Y` hingga 50 langkah. |
| **US-05** | **Sebagai** Remote Worker, **saya ingin** melihat simulasi arah cahaya alami yang masuk melalui jendela pada mode Siang, **supaya** saya dapat memilih posisi meja dan monitor yang nyaman tanpa terganggu silau atau bayangan yang mengganggu. | Mode Siang menampilkan sumber cahaya matahari direksional berbayangan halus (*soft shadow*) dengan kontrol sudut arah (azimuth 0-360 derajat) dan ketinggian (elevasi 15-75 derajat) yang menembus area jendela secara visual menuju permukaan ruang dan monitor. |
| **US-06** | **Sebagai** WFH Enthusiast, **saya ingin** beralih ke mode Malam serta menyalakan atau mengatur sumber cahaya buatan seperti lampu meja dan pendar layar monitor, **supaya** saya bisa merancang pencahayaan kerja yang nyaman dan estetis saat bekerja di malam hari. | Mode Malam meredupkan cahaya lingkungan; lampu meja, *lightbar*, dan lampu lantai dapat dinyalakan/dimatikan serta diatur intensitas dan suhu warnanya (hangat/netral/dingin); layar monitor dan laptop memancarkan pendar *emissive* saat aktif. |
| **US-07** | **Sebagai** pengguna yang mengutamakan privasi dan kepraktisan, **saya ingin** langsung merancang tanpa login dengan penyimpanan otomatis di browser serta fitur ekspor/impor file `.json`, **supaya** saya bisa menyimpan beberapa versi desain di komputer sendiri dan membukanya kembali kapan saja. | Proyek tersimpan otomatis di IndexedDB dalam 1 detik setelah perubahan berhenti; ekspor menghasilkan file `.json` berversi (`schema_version`); impor memvalidasi struktur dan menampilkan pesan galat jelas jika file tidak valid tanpa merusak proyek yang ada. |
| **US-08** | **Sebagai** WFH Enthusiast, **saya ingin** mengekspor tangkapan layar 3D beresolusi bersih dalam format PNG dari sudut pandang kamera yang saya pilih, **supaya** saya dapat menjadikannya panduan saat menata ruang asli atau membagikannya ke teman dan komunitas. | Modal ekspor memungkinkan pilihan resolusi 1080p (1920 x 1080) atau 2K (2560 x 1440) dan opsi tampil/sembunyi *grid* lantai; berkas PNG terunduh bersih tanpa gizmo, seleksi, maupun panel UI. |

---

## 6. Spesifikasi Katalog Aset Parametrik Inti (MVP — 12 Aset)

Seluruh aset dibangun sebagai modul geometri prosedural ringan (*low-to-mid poly*, permukaan *matte*). Satuan input dimensi adalah **sentimeter (`cm`)**, kecuali diagonal layar menggunakan **inci (`"`)** yang otomatis dikonversi ke `cm` (rasio 16:9 untuk layar datar dan 21:9 untuk *ultrawide*).

| No | `id` Katalog | Nama Aset | Kategori | Bidang *Snap* | Parameter Dimensi (Min - Maks) | Slot Material | Cahaya Malam |
|---|---|---|---|---|---|---|---|
| 1 | `desk_rect` | Meja Kerja Persegi Panjang | `desk` | `floor` | Lebar 80-240, Dalam 50-100, Tinggi 65-125 cm | `top`, `legs` | Tidak |
| 2 | `desk_lshape` | Meja Kerja Bentuk L | `desk` | `floor` | Lebar Utama 120-240, Sisi Sayap 100-200, Dalam 50-80, Tinggi 65-125 cm, Arah Sayap (Kiri/Kanan) | `top`, `legs` | Tidak |
| 3 | `chair_ergo` | Kursi Kerja Ergonomis | `chair` | `floor` | Lebar Dudukan 45-60, Tinggi Total 95-130 cm | `seat`, `backrest`, `frame` | Tidak |
| 4 | `monitor_flat` | Monitor Datar (16:9) | `tech` | `tabletop` | Diagonal 22"-32", Tinggi Penyangga 10-25 cm | `bezel`, `stand` | Ya (*emissive*) |
| 5 | `monitor_ultra` | Monitor Ultrawide (21:9) | `tech` | `tabletop` | Diagonal 29"-49", Tinggi Penyangga 10-25 cm | `bezel`, `stand` | Ya (*emissive*) |
| 6 | `laptop_stand` | Laptop + Stand | `tech` | `tabletop` | Diagonal 13"-17", Sudut Stand (Datar/Miring) | `chassis`, `stand` | Ya (*emissive*) |
| 7 | `pc_tower` | Casing PC Tower | `tech` | `floor` / `tabletop` | Tipe Ukuran (`SFF`, `Mid-Tower`, `Full-Tower`) | `body`, `accent` | Opsional (*emissive*) |
| 8 | `drawer_unit` | Laci Bawah Meja (*Drawer*) | `storage` | `floor` | Lebar 35-60, Dalam 45-65, Tinggi 55-72 cm | `body`, `front` | Tidak |
| 9 | `bookshelf` | Rak Buku / Kabinet Berdiri | `storage` | `floor` | Lebar 50-180, Dalam 25-45, Tinggi 80-220 cm, Jumlah Tingkat 2-6 | `frame`, `shelves` | Tidak |
| 10 | `wall_shelf` | Rak Dinding (*Floating Shelf*) | `storage` | `wall` | Lebar 40-180, Dalam 15-30 cm, Elevasi 80-200 cm | `board` | Tidak |
| 11 | `lamp_desk` | Lampu Meja Kerja | `lighting` | `tabletop` | Tinggi 30-60 cm | `shade`, `base` | Ya (*light source*) |
| 12 | `lamp_floor` | Lampu Berdiri (*Floor Lamp*) / *Lightbar* | `lighting` | `floor` | Tinggi 120-190 cm | `shade`, `pole` | Ya (*light source*) |

---

## 7. Alur Pengguna & Arsitektur Halaman

### Alur Pengguna (*End-to-End Flow*)
1. **Validasi Perangkat & Akses Instan:** Pengguna membuka RekaRuang di browser desktop (lebar layar minimal 1024 px, WebGL2 aktif) dan langsung mendarat di **Workspace Hub** tanpa login. Jika dibuka di layar sempit atau tanpa WebGL, sistem menampilkan layar *fallback* informatif.
2. **Inisiasi Proyek:** Pengguna memilih **Mulai Ruang Baru**, memilih salah satu dari 2-3 *starter template* WFH, membuka proyek tersimpan lokal, atau mengimpor berkas `.json`.
3. **Konfigurasi Struktur Ruang:** Pengguna memilih bentuk ruang (`Persegi Panjang` atau `L-Shape`), memasukkan ukuran ruang dan tinggi dinding (`cm`), menempatkan pintu/jendela pada dinding, serta memilih warna/material lantai dan dinding.
4. **Penataan Aset 3D:** Pengguna menambahkan aset dari katalog kiri ke kanvas 3D. Objek otomatis *snap* ke lantai, dinding, atau permukaan meja (dan mengikat relasi induk-anak jika diletakkan di atas meja). Pengguna menggeser, memutar, menduplikasi, atau memakai *Undo/Redo*.
5. **Kustomisasi Parametrik & Material:** Pengguna mengeklik objek untuk membuka Inspektor kanan, menyesuaikan dimensi agar identik dengan barang asli, dan mengganti kombinasi material *matte*.
6. **Simulasi Pencahayaan Siang/Malam:** Pengguna menguji **Mode Siang** dengan menggeser sudut matahari yang masuk melalui jendela, lalu beralih ke **Mode Malam** untuk menyalakan lampu meja, lampu lantai, dan pendar layar monitor.
7. **Ekspor & Arsip Portabel:** Perubahan tersimpan otomatis di IndexedDB. Pengguna menekan **Ekspor PNG** untuk mengunduh gambar bersih beresolusi tinggi dan/atau **Simpan Proyek (.json)** sebagai arsip lokal portabel.

### Daftar Halaman & Antarmuka Utama

| Halaman / Tampilan | Rute | Komponen & Fungsi Utama |
|---|---|---|
| **Workspace Hub** | `/` | Header ringkas (logo, tautan repositori *open-source*, versi), CTA **Mulai Ruang Baru** & **Impor `.json`**, galeri 2-3 *starter template* WFH, daftar kartu proyek lokal (thumbnail terkompresi, judul, waktu ubah, tombol buka/duplikat/ekspor/hapus), serta tombol **Hapus Semua Data Lokal**. |
| **Editor 3D Utama** | `/editor/:projectId` | **Top Toolbar:** edit nama proyek, status *auto-save*, *Undo/Redo*, sakelar Siang/Malam + slider arah/elevasi matahari, tombol **Ekspor PNG**, **Simpan/Impor `.json`**, dan tombol pintasan keyboard. **Panel Kiri:** tab Ruang (preset, dimensi, pintu/jendela, material ruang) & tab Katalog 12 Aset WFH. **Kanvas 3D Tengah:** viewport WebGL2, gizmo geser/putar, kontrol kamera. **Panel Kanan (Inspektor Kontekstual):** parameter ukuran objek, slot material *matte*, sakelar & warna cahaya, aksi duplikat/hapus. **Status Bar Bawah:** ukuran objek aktif, tombol *reset* kamera, dan indikator FPS. |
| **Modal Ekspor PNG** | Overlay Editor | Pratinjau bidikan aktif, pilihan resolusi (1080p / 2K), sakelar tampil/sembunyi *grid* lantai, tombol unduh PNG. |
| **Modal Impor & Validasi `.json`** | Overlay Hub / Editor | Ringkasan nama proyek & `schema_version` file unggahan, indikator migrasi skema otomatis jika versi lama, atau pesan galat terperinci jika validasi gagal. |
| **Modal Panduan Shortcut** | Overlay Editor | Tabel ringkas kontrol *mouse* (orbit, pan, zoom) dan *shortcut keyboard* (`R`, `Delete`, `Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+D`, `Esc`). |
| **Layar Fallback Mobile / Non-WebGL** | Guard Otomatis | Penjelasan singkat bahwa editor dioptimalkan untuk *mouse* & *keyboard* di desktop, tombol salin tautan, dan tautan dokumentasi repositori. |

---

## 8. Rancangan Skema Database & Kontrak Data `.json`

Penyimpanan lokal MVP menggunakan **IndexedDB** (misalnya melalui *Dexie.js*) dengan struktur tabel relasional standar SQL agar siap dimigrasi ke PostgreSQL/SQLite pada fase jangka panjang jika fitur sinkronisasi *cloud* dikembangkan.

### Definisi Tabel

#### 1. `projects`
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `UUID` | **PK** |
| `schema_version` | `VARCHAR(16)` | `NOT NULL` (MVP: `"1.0.0"`) |
| `name` | `VARCHAR(120)` | `NOT NULL` (teks polos tervalidasi, tanpa HTML) |
| `thumbnail_blob` | `BLOB` | `NULLABLE` (WebP/JPEG terkompresi, maksimal 30 KB) |
| `camera_state` | `JSON` | `NOT NULL` (`{ position: [x,y,z], target: [x,y,z] }`) |
| `created_at` | `TIMESTAMP` | `NOT NULL` |
| `updated_at` | `TIMESTAMP` | `NOT NULL` |

#### 2. `rooms`
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `UUID` | **PK** |
| `project_id` | `UUID` | **FK** merujuk ke `projects.id` (`UNIQUE`, `ON DELETE CASCADE`) |
| `preset_type` | `ENUM` | `'rectangle'`, `'l_shape'` |
| `dimensions` | `JSON` | `NOT NULL` (`rectangle`: `{ widthCm, depthCm }`; `l_shape`: `{ outerWidthCm, outerDepthCm, cutoutWidthCm, cutoutDepthCm, cutoutCorner }`) |
| `wall_height_cm` | `INT` | `NOT NULL` (rentang `220`-`400`, default `280`) |
| `wall_material_id` | `VARCHAR(64)` | **FK** merujuk ke `materials.id` |
| `floor_material_id` | `VARCHAR(64)` | **FK** merujuk ke `materials.id` |

#### 3. `room_openings`
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `UUID` | **PK** |
| `room_id` | `UUID` | **FK** merujuk ke `rooms.id` (`ON DELETE CASCADE`) |
| `type` | `ENUM` | `'door'`, `'window'` |
| `wall_index` | `INT` | `NOT NULL` (indeks segmen dinding searah jarum jam: 0-3 untuk persegi panjang, 0-5 untuk `l_shape`) |
| `offset_cm` | `FLOAT` | `NOT NULL` (jarak horizontal dari sudut awal segmen, minimal `15`) |
| `elevation_cm` | `FLOAT` | `NOT NULL` (`0` untuk pintu; `40`-`150` untuk jendela) |
| `width_cm` | `FLOAT` | `NOT NULL` |
| `height_cm` | `FLOAT` | `NOT NULL` |
| `frame_material_id` | `VARCHAR(64)` | **FK** merujuk ke `materials.id` |

#### 4. `lighting_configs`
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `UUID` | **PK** |
| `project_id` | `UUID` | **FK** merujuk ke `projects.id` (`UNIQUE`, `ON DELETE CASCADE`) |
| `mode` | `ENUM` | `'day'`, `'night'` |
| `sun_azimuth_deg` | `FLOAT` | `0`-`360` |
| `sun_elevation_deg` | `FLOAT` | `15`-`75` |
| `ambient_intensity` | `FLOAT` | `0.0`-`1.0` |
| `ambient_color_hex` | `VARCHAR(7)` | Kode hex valid (default siang `#FFF8EE`, malam `#1E2433`) |

#### 5. `asset_catalog` *(Tabel Referensi / Seed Aplikasi)*
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `VARCHAR(64)` | **PK** (misal `'desk_rect'`, `'monitor_flat'`) |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `category` | `ENUM` | `'desk'`, `'chair'`, `'tech'`, `'storage'`, `'lighting'` |
| `generator_key` | `VARCHAR(64)` | `NOT NULL` (kunci modul generator prosedural) |
| `placement_surface` | `ENUM` | `'floor'`, `'wall'`, `'tabletop'` |
| `param_schema` | `JSON` | `NOT NULL` (definisi min, maks, langkah, dan default) |
| `supports_light_source` | `BOOLEAN` | `DEFAULT FALSE` |

#### 6. `materials` *(Tabel Referensi / Seed Aplikasi)*
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `VARCHAR(64)` | **PK** |
| `name` | `VARCHAR(80)` | `NOT NULL` |
| `category` | `ENUM` | `'wood'`, `'solid'`, `'metal'`, `'fabric'`, `'floor'`, `'wall'` |
| `color_hex` | `VARCHAR(7)` | `NOT NULL` |
| `roughness` | `FLOAT` | `NOT NULL` (`0.65`-`0.95` untuk mempertahankan karakter *matte*) |
| `texture_key` | `VARCHAR(64)` | `NULLABLE` |

#### 7. `scene_objects`
| Kolom | Tipe Data | Constraint & Keterangan |
|---|---|---|
| `id` | `UUID` | **PK** |
| `project_id` | `UUID` | **FK** merujuk ke `projects.id` (`ON DELETE CASCADE`) |
| `catalog_asset_id` | `VARCHAR(64)` | **FK** merujuk ke `asset_catalog.id` |
| `parent_object_id` | `UUID` | **FK** merujuk ke `scene_objects.id` (`NULLABLE`, `ON DELETE CASCADE`) |
| `position_x` | `FLOAT` | `NOT NULL` (cm; global dari sudut kiri-belakang jika tanpa induk, atau offset lokal dari pusat induk jika memiliki `parent_object_id`) |
| `position_y` | `FLOAT` | `NOT NULL` (cm; otomatis dikunci ke permukaan atas induk bila terikat pada meja) |
| `position_z` | `FLOAT` | `NOT NULL` (cm; aturan global/lokal sama dengan `position_x`) |
| `rotation_y_deg` | `FLOAT` | `NOT NULL` (rotasi lokal relatif terhadap induk bila terikat) |
| `custom_params` | `JSON` | `NOT NULL` (parameter dimensi aktif sesuai `param_schema`) |
| `material_overrides` | `JSON` | `NOT NULL` (peta `slot_name` ke `materials.id`) |
| `light_state` | `JSON` | `NULLABLE` (`{ isOn: boolean, intensity: number, colorHex: string }`) |

### Relasi Utama
* `projects` (1) ke (1) `rooms` dan `projects` (1) ke (1) `lighting_configs`.
* `rooms` (1) ke (N) `room_openings`.
* `projects` (1) ke (N) `scene_objects`.
* `scene_objects` (1) ke (N) `scene_objects` via `parent_object_id` (hierarki permukaan meja dan perangkat di atasnya; kedalaman dibatasi maksimal 1 tingkat induk-anak di MVP agar menghindari siklus rekursif).
* `asset_catalog` (1) ke (N) `scene_objects` dan `materials` (1) ke (N) `rooms`, `room_openings`, `scene_objects`.

### Contoh Struktur Berkas Ekspor `.json`
```json
{
  "schemaVersion": "1.0.0",
  "exportedAt": "2026-11-30T15:30:00Z",
  "project": {
    "name": "Home Office Sudut L - Nadia",
    "cameraState": { "position": [320, 240, 340], "target": [150, 75, 120] }
  },
  "room": {
    "presetType": "l_shape",
    "dimensions": {
      "outerWidthCm": 360,
      "outerDepthCm": 320,
      "cutoutWidthCm": 120,
      "cutoutDepthCm": 140,
      "cutoutCorner": "top-right"
    },
    "wallHeightCm": 280,
    "wallMaterialId": "wall_warm_white",
    "floorMaterialId": "floor_oak_matte",
    "openings": [
      {
        "type": "window",
        "wallIndex": 0,
        "offsetCm": 60,
        "elevationCm": 90,
        "widthCm": 140,
        "heightCm": 120,
        "frameMaterialId": "solid_white_matte"
      }
    ]
  },
  "lighting": {
    "mode": "day",
    "sunAzimuthDeg": 135,
    "sunElevationDeg": 42,
    "ambientIntensity": 0.55,
    "ambientColorHex": "#FFF8EE"
  },
  "objects": [
    {
      "id": "obj-desk-01",
      "catalogAssetId": "desk_rect",
      "parentObjectId": null,
      "position": [130, 0, 40],
      "rotationYDeg": 0,
      "customParams": { "widthCm": 150, "depthCm": 70, "heightCm": 74 },
      "materialOverrides": { "top": "wood_oak_matte", "legs": "metal_black_matte" },
      "lightState": null
    }
  ]
}
```

---

## 9. Spesifikasi Teknis, Performance Budget, & Penanganan Edge Case

### Bahasa UI & Arsitektur *i18n*
* Bahasa UI default MVP adalah **Bahasa Indonesia**, namun seluruh string antarmuka wajib dipisahkan dalam berkas kamus *i18n* (misal `locales/id.json`) agar kontributor komunitas dapat menambahkan Bahasa Inggris tanpa menyentuh logika komponen.

### Performance Budget 3D (Target Laptop Tanpa GPU *Dedicated*)
* **Batas Pencahayaan Aktif:**
  * *Mode Siang:* Maksimal **1 Directional Light** pembuat bayangan (*shadow map* maksimal 1024 x 1024 px, *PCFSoftShadowMap*) + 1 *Hemisphere/Ambient Light*.
  * *Mode Malam:* Maksimal **4 Point/Spot Light aktif secara bersamaan** (tanpa *shadow map* berat, atau maksimal 1 lampu utama berbayangan). Jika pengguna menyalakan lampu ke-5, UI menampilkan notifikasi ramah bahwa maksimum 4 sumber cahaya dinamis telah tercapai. Layar monitor dan laptop memakai material *emissive* sehingga tidak membebani kuota cahaya.
* **Adaptive Device Pixel Ratio (DPR):** Dibatasi maksimal `1.5` saat interaksi *drag*/orbit berlangsung dan hingga `2.0` saat diam; jika FPS rata-rata turun di bawah 24 selama 3 detik, kualitas bayangan diturunkan otomatis.
* **Pembaruan Geometri Parametrik:** Setiap modul generator wajib membuang (*dispose*) `BufferGeometry` lama ketika parameter berubah guna mencegah kebocoran memori GPU (*VRAM leak*).

### Penanganan Edge Case Wajib
1. **Pengecilan Ruang / Penggantian Preset:** Saat dinding diperkecil, objek yang keluar area otomatis digeser masuk (*auto-clamp*) ke titik valid terdekat beserta notifikasi *toast*. Saat berpindah dari `l_shape` ke `rectangle`, sistem menampilkan dialog konfirmasi jika ada bukaan (`room_openings`) pada segmen dinding yang akan hilang.
2. **Validasi Bukaan Dinding:** Pintu dan jendela tidak boleh tumpang tindih, minimal berjarak 15 cm dari sudut dinding dan minimal 15 cm antar bukaan pada segmen yang sama, serta tidak melebihi tinggi dinding dikurangi 15 cm.
3. **Perubahan atau Penghapusan Objek Induk:** Mengubah tinggi meja otomatis memperbarui `position_y` seluruh objek anak; mengecilkan lebar/kedalaman meja otomatis meng-*clamp* objek anak agar tetap berada di permukaan meja. Menghapus meja akan ikut menghapus objek di atasnya (*cascade delete*) yang dapat dibatalkan seketika lewat `Ctrl/Cmd+Z`.
4. **Pemulihan `webglcontextlost`:** Aplikasi menangkap event kehilangan konteks WebGL, menyimpan state terakhir ke IndexedDB, dan menampilkan tombol muat ulang kanvas tanpa kehilangan progres.
5. **Kegagalan IndexedDB / Mode Privat:** Jika kuota penuh atau browser memblokir IndexedDB, aplikasi tetap berjalan di memori (*in-memory fallback*) dengan banner peringatan permanen agar pengguna rutin mengekspor file `.json`.
6. **Efisiensi Riwayat *Undo/Redo*:** Snapshot riwayat hanya dicatat pada akhir aksi (`pointerup` atau konfirmasi input, *debounce* 300 ms) dan dibatasi maksimal 50 langkah terakhir.

---

## 10. Keamanan, Privasi, & Kepatuhan Local-First

### Keamanan Impor File `.json`
* **Validasi Skema Ketat:** Seluruh file `.json` impor wajib melewati *parser* dan validator skema *runtime* (seperti Zod) sebelum masuk ke state aplikasi atau IndexedDB.
* **Pencegahan *Prototype Pollution* & XSS:** Menolak kunci berbahaya (`__proto__`, `constructor`, `prototype`), membuang seluruh properti asing yang tidak dikenali skema, serta merender seluruh teks (`project.name`, dll.) secara aman tanpa injeksi HTML mentah.
* **Batas Anti-DoS (*Resource Exhaustion*):** File `.json` ditolak jika melebihi **5 MB**, mengandung lebih dari **150 objek (`scene_objects`)**, lebih dari **20 bukaan (`room_openings`)**, atau melanggar batas dimensi minimum/maksimum katalog (nilai di luar rentang ditolak atau di-*clamp* dengan peringatan).

### Privasi & Tata Kelola *Open-Source*
* **100% Local-First & Zero-Telemetry:** Tidak ada data ruang, gambar PNG, maupun metrik penggunaan yang dikirim ke server eksternal. Font dan seluruh aset dasar di-*bundle* secara lokal (*self-hosted*).
* **Content Security Policy (CSP):** Header CSP membatasi pemuatan skrip dan koneksi jaringan keluar hanya ke *origin* aplikasi sendiri.
* **Kontrol Data pada Perangkat Bersama:** Tersedia tombol **Hapus Semua Data Lokal** di Workspace Hub (dengan konfirmasi ganda) untuk membersihkan seluruh IndexedDB dalam satu klik.
* **Kebersihan Ekspor PNG:** Hasil unduhan PNG dibangkitkan langsung dari *offscreen/canvas buffer* tanpa menyisipkan metadata sistem atau informasi pengguna.
* **Keamanan Kontribusi Komunitas:** Modul generator aset parametrik wajib berupa fungsi murni (*pure functions*) yang hanya mengembalikan geometri/material 3D tanpa akses DOM, penyimpanan lokal, maupun jaringan, diverifikasi melalui aturan *linting* dan ulasan PR.

---

## 11. Risiko, Mitigasi, & Peta Jalan Evolusi

| Risiko | Dampak | Strategi Mitigasi |
|---|---|---|
| **Distorsi Visual Aset Parametrik** | Objek terlihat aneh saat ukuran diubah ekstrem | Terapkan komposisi sub-bagian prosedural (papan terpisah dari kaki/bingkai) dan uji visual batas min-maks pada seluruh 12 aset sebelum rilis. |
| **Penurunan FPS di Laptop Lama** | Pengalaman seret objek patah-patah | Batasi cahaya aktif malam (maks 4), gunakan geometri rendah-sedang tanpa tekstur PBR berat, dan terapkan *adaptive DPR*. |
| **Perubahan Skema Data di Masa Depan** | File `.json` pengguna lama gagal dibuka di v2.0 | Wajibkan field `schemaVersion` (SemVer) dan siapkan fungsi migrator berurutan (`migrate_1_0_to_1_1`, dst.) sejak rilis pertama. |
| **Kurva Belajar Navigasi 3D** | Pengguna non-3D kebingungan memutar kamera atau menaruh monitor di meja | Sediakan *starter template* siap ubah, *auto-snapping* cerdas ke permukaan meja, dan panduan *shortcut* ringkas yang mudah diakses. |

### Peta Jalan Singkat
* **Fase 1 (MVP v1.0):** 5 fitur wajib, 12 aset parametrik inti, simulasi Siang/Malam, IndexedDB + ekspor/impor `.json` v1.0.0 & PNG.
* **Fase 2 (v1.1 — Penguatan UX & Komunitas):** Indikator jarak *real-time*, preset kamera cepat, zona gerak kursi, dukungan dwi-bahasa (ID/EN), serta panduan kontribusi aset parametrik bagi komunitas.
* **Fase 3 (v2.0 — Ekspansi Jangka Panjang):** Evaluasi *custom floorplan* poligon, pustaka aset komunitas terverifikasi, serta opsi sinkronisasi *cloud* secara opsional (tetap *local-first*).

---

*Copyright (c) 2026 Hizbullah Hasan Ibrahim. Dokumen PRD RekaRuang v1.0.*