# System Design Document (SDD): RekaRuang

| Atribut | Detail |
| ----- | ----- |
| **Nama Produk** | RekaRuang — 3D Room & Workspace Configurator |
| **Versi Dokumen** | 1.0 (Arsitektur Next.js + Web 3D + MySQL) |
| **Referensi** | `PRD.md` RekaRuang v1.0 |
| **Tanggal** | 30 November 2026 |
| **Lisensi** | MIT License (Open-Source) |
| **Hak Cipta** | Copyright (c) 2026 Hizbullah Hasan Ibrahim |

---

## 1. Gambaran Umum Arsitektur Sistem

RekaRuang dirancang menggunakan arsitektur **Hybrid Local-First & Server-Backed** berbasis **Next.js (App Router)** dan **MySQL 8.0**. Pendekatan ini mempertahankan pengalaman instan tanpa login sesuai `PRD.md` melalui penyimpanan browser (*IndexedDB*), sekaligus menyediakan lapisan persistensi **MySQL** melalui *Next.js Route Handlers* untuk kebutuhan *self-hosting*, penyimpanan lintas perangkat, dan skalabilitas jangka panjang.

```text
+-----------------------------------------------------------------------+
|                        BROWSER (Desktop-First)                        |
|                                                                       |
|  +-----------------------+     +-----------------------------------+  |
|  | Next.js Client UI     |     | 3D Viewport (React Three Fiber)   |  |
|  | (Toolbar, Katalog,    |<--->| - Procedural Asset Generators     |  |
|  |  Inspektor, Modal)    |     | - Snapping & Parent-Child Engine  |  |
|  +-----------+-----------+     | - Day/Night Lighting Pipeline     |  |
|              |                 +-----------------+-----------------+  |
|              v                                   v                    |
|  +-----------------------------------------------------------------+  |
|  |       State Management (Zustand + Zundo Undo/Redo 50 Step)      |  |
|  +-------------------------------+---------------------------------+  |
|                                  | (Debounced Auto-Save 1000ms)       |
|                                  v                                    |
|  +-----------------------------------------------------------------+  |
|  |               Unified StorageAdapter Interface                  |  |
|  +----------------+-------------------------------+----------------+  |
|                   |                               |                   |
|        (Mode Lokal / Offline)            (Mode Server / Self-Hosted)  |
|                   v                               v                   |
|          +----------------+              +------------------+         |
|          |   IndexedDB    |              |  REST API Fetch  |         |
|          |   (Dexie.js)   |              |  (/api/projects) |         |
|          +----------------+              +--------+---------+         |
+---------------------------------------------------|-------------------+
                                                    | HTTPS / JSON (Zod)
                                                    v
+-----------------------------------------------------------------------+
|                    NEXT.JS SERVER (App Router)                        |
|  +-----------------------------------------------------------------+  |
|  | Route Handlers (/api/projects, /api/catalog, /api/import)       |  |
|  | - Zod Schema Validation & Anti-DoS Guard                        |  |
|  | - Drizzle ORM Query Layer                                       |  |
|  +-------------------------------+---------------------------------+  |
+----------------------------------|------------------------------------+
                                   | MySQL Protocol (Connection Pool)
                                   v
+-----------------------------------------------------------------------+
|                         MySQL 8.0 DATABASE                            |
|  projects | rooms | room_openings | lighting_configs | scene_objects  |
|  asset_catalog (seed) | materials (seed)                              |
+-----------------------------------------------------------------------+
```

---

## 2. Rekomendasi Tech Stack

| Lapisan | Teknologi | Alasan Pemilihan |
| ----- | ----- | ----- |
| **Framework Fullstack** | **Next.js 15+ (App Router, TypeScript)** | Menyatukan UI React, *routing*, *API Route Handlers*, dan optimasi *bundling* dalam satu repositori *open-source*. |
| **Engine 3D Web** | **Three.js + React Three Fiber (R3F) + `@react-three/drei`** | Ekosistem WebGL2 paling matang; deklaratif terhadap state React, mudah mengontrol *disposal* memori GPU dan *adaptive DPR*. |
| **Styling & UI** | **Tailwind CSS + shadcn/ui (Radix Primitives)** | Komponen panel, slider, modal, dan dialog yang aksesibel, ringan, serta tanpa ketergantungan *runtime* berat. |
| **State & Riwayat** | **Zustand + `zundo` + `immer`** | Pembaruan state 3D cepat tanpa memicu *re-render* berlebih; `zundo` menyediakan *Undo/Redo* terukur hingga 50 langkah. |
| **Database Server** | **MySQL 8.0+** | Relasional stabil dengan dukungan tipe data `JSON` native, indeks kuat, dan mudah di-*deploy* mandiri (*self-hosted*). |
| **ORM & Migrasi** | **Drizzle ORM (`mysql2`)** | *Type-safe* penuh, sangat ringan (*zero-overhead*), sintaks dekat dengan SQL murni, dan migrasi skema deterministik. |
| **Penyimpanan Lokal** | **Dexie.js (IndexedDB)** | Menyimpan proyek lokal dan *thumbnail* biner secara andal saat pengguna memakai mode tanpa server/offline. |
| **Validasi & i18n** | **Zod + `next-intl`** | Satu skema Zod dipakai bersama di *client* (impor `.json`) dan *server* (validasi API); `next-intl` menyiapkan dukungan ID/EN. |

---

## 3. Struktur Folder Proyek (Next.js App Router)

Pemisahan tegas dilakukan antara kode UI Next.js, *engine* 3D murni, dan lapisan database agar kontributor *open-source* dapat menambah aset parametrik tanpa menyentuh konfigurasi server atau database.

```text
rekaruang/
├── public/
│   └── textures/                 # Tekstur matte ringan (kayu halus, lantai) self-hosted
├── locales/
│   └── id.json                   # Kamus i18n default Bahasa Indonesia
├── drizzle/                      # File migrasi SQL otomatis dari Drizzle Kit
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Root layout, font lokal, CSP/metadata
│   │   ├── page.tsx              # Workspace Hub (/)
│   │   ├── editor/
│   │   │   └── [projectId]/
│   │   │       └── page.tsx      # Editor 3D Utama (dynamic import Canvas ssr: false)
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── catalog/route.ts  # GET katalog aset & material dari MySQL
│   │       └── projects/
│   │           ├── route.ts      # GET daftar proyek, POST buat proyek baru
│   │           ├── import/route.ts # POST validasi & impor file .json
│   │           └── [id]/route.ts # GET, PUT (auto-save), DELETE proyek
│   ├── components/
│   │   ├── hub/                  # Kartu proyek, starter templates, modal impor
│   │   ├── editor/               # TopToolbar, LeftPanel, RightInspector, StatusBar
│   │   ├── viewport/             # Canvas3D.tsx, RoomMesh.tsx, SceneObjectMesh.tsx, LightingRig.tsx
│   │   └── guards/               # DesktopOnlyGuard.tsx, WebGLFallback.tsx
│   ├── engine/                   # PURE 3D LOGIC (Tanpa React/DOM/Network)
│   │   ├── generators/           # 12 modul generator aset parametrik (pure functions)
│   │   │   ├── index.ts          # AssetGeneratorRegistry
│   │   │   ├── deskRect.ts
│   │   │   ├── deskLShape.ts
│   │   │   ├── monitorFlat.ts
│   │   │   └── ...
│   │   ├── room/                 # Builder dinding rectangle/l_shape & pemotong bukaan
│   │   ├── spatial/              # Algoritma snapping, auto-clamping, parent-child math
│   │   └── export/               # Offscreen PNG renderer & serializer .json
│   ├── store/
│   │   ├── useEditorStore.ts     # Zustand + Zundo (Undo/Redo 50 step)
│   │   └── storageAdapter.ts     # Abstraksi IndexedDB (Dexie) <-> MySQL API
│   ├── db/
│   │   ├── mysql/
│   │   │   ├── index.ts          # Connection pool mysql2 + Drizzle instance
│   │   │   ├── schema.ts         # Definisi 7 tabel MySQL
│   │   │   └── seed.ts           # Seed 12 aset katalog & palet material matte
│   │   └── local/
│   │       └── dexie.ts          # Skema cermin IndexedDB
│   └── lib/
│       ├── validators/           # Skema Zod (projectSchema, importJsonSchema)
│       └── migrations/           # Migrator versi .json (migrate_1_0_to_1_1, dst.)
├── docker-compose.yml            # Setup cepat Next.js + MySQL 8.0
├── drizzle.config.ts
└── next.config.ts
```

---

## 4. Arsitektur 3D Engine & Aset Parametrik

### A. Kontrak Generator Aset Parametrik (*Pure Functions*)
Setiap aset di `src/engine/generators/` wajib mengimplementasikan antarmuka murni tanpa efek samping agar aman bagi kontribusi komunitas *open-source*:

```ts
export interface GeneratedPart {
  slotName: string; // misal: 'top', 'legs', 'bezel', 'screen'
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation?: [number, number, number];
  isEmissiveScreen?: boolean;
}

export type AssetGeneratorFn = (params: Record<string, number | string>) => {
  parts: GeneratedPart[];
  boundingBoxCm: { width: number; depth: number; height: number };
  tabletopSurfaceY?: number; // Khusus meja, untuk pengikatan objek anak
};
```

* **Manajemen Memori GPU (*Disposal*):** Di komponen `SceneObjectMesh.tsx`, setiap kali `custom_params` berubah, `useEffect` cleanup wajib memanggil `geometry.dispose()` pada seluruh `GeneratedPart` lama untuk mencegah *VRAM leak*.
* **Integrasi SSR Next.js:** Komponen `Canvas3D.tsx` dimuat menggunakan `next/dynamic` dengan `{ ssr: false }` agar API WebGL/browser tidak dieksekusi di sisi server Next.js.

### B. Sistem Koordinat & Relasi Induk–Anak (*Snapping*)
1. **Objek Lantai (`parent_object_id === null`):** Posisi `(x, y, z)` disimpan dalam koordinat global ruangan (satuan `cm`, titik asal `(0,0,0)` pada sudut kiri-belakang ruangan).
2. **Objek di Atas Meja (`parent_object_id !== null`):** Saat monitor atau lampu meja diseret di atas `desk_rect` atau `desk_lshape`, raycaster mendeteksi `tabletopSurfaceY` meja. Koordinat anak disimpan **relatif terhadap pusat meja induk**, sehingga saat meja digeser atau diputar, anak otomatis ikut bergerak melalui hierarki `<group>` Three.js.
3. **Auto-Clamping:** Ketika dimensi ruangan atau meja induk diperkecil, utilitas `src/engine/spatial/clamp.ts` menghitung ulang batas valid dan menggeser objek agar tidak keluar dinding atau melayang di luar meja.

### C. Pipeline Pencahayaan Siang/Malam (*Performance Budget*)
* **Mode Siang:** Menggunakan 1 `DirectionalLight` (shadow map `1024x1024`, `PCFSoftShadowMap`) yang posisinya dihitung secara trigonometri dari `sun_azimuth_deg` dan `sun_elevation_deg`, ditambah 1 `HemisphereLight`.
* **Mode Malam:** Menurunkan intensitas `AmbientLight` ke warna malam (`#1E2433`). Sistem melacak jumlah objek dengan `light_state.isOn === true` pada kategori `lighting` dan membatasi maksimal **4 `PointLight`/`SpotLight` aktif**. Monitor dan laptop hanya menggunakan properti `emissive` pada material layar sehingga tidak memakai kuota lampu.

---

## 5. Desain Database MySQL 8.0

Skema MySQL di bawah ini memetakan 7 tabel dari `PRD.md` secara langsung. Semua ID menggunakan `CHAR(36)` (UUID v4) agar konsisten antara ID yang dibuat di browser (mode lokal) dan ID yang disimpan di server MySQL.

```sql
-- 1. Tabel Referensi Material (Seed)
CREATE TABLE materials (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  category ENUM('wood', 'solid', 'metal', 'fabric', 'floor', 'wall') NOT NULL,
  color_hex CHAR(7) NOT NULL,
  roughness DECIMAL(3,2) NOT NULL DEFAULT 0.85,
  texture_key VARCHAR(64) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Referensi Katalog Aset Parametrik (Seed)
CREATE TABLE asset_catalog (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category ENUM('desk', 'chair', 'tech', 'storage', 'lighting') NOT NULL,
  generator_key VARCHAR(64) NOT NULL,
  placement_surface ENUM('floor', 'wall', 'tabletop') NOT NULL,
  param_schema JSON NOT NULL,
  supports_light_source BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Proyek Utama
CREATE TABLE projects (
  id CHAR(36) PRIMARY KEY,
  schema_version VARCHAR(16) NOT NULL DEFAULT '1.0.0',
  name VARCHAR(120) NOT NULL,
  thumbnail_blob MEDIUMBLOB NULL,
  camera_state JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_projects_updated_at (updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Struktur Ruangan (1:1 dengan projects)
CREATE TABLE rooms (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36) NOT NULL UNIQUE,
  preset_type ENUM('rectangle', 'l_shape') NOT NULL DEFAULT 'rectangle',
  dimensions JSON NOT NULL,
  wall_height_cm INT NOT NULL DEFAULT 280,
  wall_material_id VARCHAR(64) NOT NULL,
  floor_material_id VARCHAR(64) NOT NULL,
  CONSTRAINT fk_rooms_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_rooms_wall_mat FOREIGN KEY (wall_material_id) REFERENCES materials(id),
  CONSTRAINT fk_rooms_floor_mat FOREIGN KEY (floor_material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Bukaan Pintu & Jendela (1:N dengan rooms)
CREATE TABLE room_openings (
  id CHAR(36) PRIMARY KEY,
  room_id CHAR(36) NOT NULL,
  type ENUM('door', 'window') NOT NULL,
  wall_index TINYINT UNSIGNED NOT NULL,
  offset_cm FLOAT NOT NULL,
  elevation_cm FLOAT NOT NULL DEFAULT 0,
  width_cm FLOAT NOT NULL,
  height_cm FLOAT NOT NULL,
  frame_material_id VARCHAR(64) NOT NULL,
  INDEX idx_openings_room (room_id),
  CONSTRAINT fk_openings_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_openings_frame_mat FOREIGN KEY (frame_material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Konfigurasi Pencahayaan (1:1 dengan projects)
CREATE TABLE lighting_configs (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36) NOT NULL UNIQUE,
  mode ENUM('day', 'night') NOT NULL DEFAULT 'day',
  sun_azimuth_deg FLOAT NOT NULL DEFAULT 135,
  sun_elevation_deg FLOAT NOT NULL DEFAULT 45,
  ambient_intensity FLOAT NOT NULL DEFAULT 0.55,
  ambient_color_hex CHAR(7) NOT NULL DEFAULT '#FFF8EE',
  CONSTRAINT fk_lighting_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Objek 3D di Kanvas (1:N dengan projects, Self-Referencing Parent)
CREATE TABLE scene_objects (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36) NOT NULL,
  catalog_asset_id VARCHAR(64) NOT NULL,
  parent_object_id CHAR(36) NULL,
  position_x FLOAT NOT NULL DEFAULT 0,
  position_y FLOAT NOT NULL DEFAULT 0,
  position_z FLOAT NOT NULL DEFAULT 0,
  rotation_y_deg FLOAT NOT NULL DEFAULT 0,
  custom_params JSON NOT NULL,
  material_overrides JSON NOT NULL,
  light_state JSON NULL,
  INDEX idx_objects_project (project_id),
  INDEX idx_objects_parent (parent_object_id),
  CONSTRAINT fk_objects_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_objects_catalog FOREIGN KEY (catalog_asset_id) REFERENCES asset_catalog(id),
  CONSTRAINT fk_objects_parent FOREIGN KEY (parent_object_id) REFERENCES scene_objects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 6. Kontrak API (Next.js Route Handlers)

Seluruh *endpoint* berada di bawah `/api/*`, menggunakan transaksi MySQL (`db.transaction(...)` di Drizzle) untuk menjaga integritas relasi saat menyimpan seluruh struktur proyek, serta memvalidasi *body* dengan Zod.

| Method | Endpoint | Fungsi Utama | Validasi & Catatan |
| ----- | ----- | ----- | ----- |
| `GET` | `/api/catalog` | Mengambil daftar 12 aset parametrik dan palet material *matte* | Di-*cache* dengan header `Cache-Control: public, max-age=3600`. |
| `GET` | `/api/projects` | Daftar ringkas proyek untuk Workspace Hub (`id`, `name`, `updated_at`, `thumbnail`) | Urut berdasarkan `updated_at DESC`, paginasi default 20 item. |
| `POST` | `/api/projects` | Membuat proyek baru (kosong atau dari *starter template*) | Transaksi atomik membuat baris di `projects`, `rooms`, dan `lighting_configs`. |
| `GET` | `/api/projects/:id` | Mengambil muatan lengkap 1 proyek (`room`, `openings`, `lighting`, `objects`) | Mengembalikan `404` jika UUID tidak ditemukan. |
| `PUT` | `/api/projects/:id` | Menyimpan pembaruan (*auto-save* / *manual save*) | Transaksi atomik: *update* `projects`/`rooms`/`lighting_configs` serta sinkronisasi `room_openings` dan `scene_objects`. |
| `DELETE` | `/api/projects/:id` | Menghapus proyek beserta seluruh relasinya | Memanfaatkan `ON DELETE CASCADE` di MySQL. |
| `POST` | `/api/projects/import` | Mengimpor dan memvalidasi berkas `.json` menjadi proyek baru | Menolak payload > 5 MB, > 150 objek, > 20 bukaan, atau kunci `__proto__`; menjalankan migrator jika `schemaVersion` lama. |

---

## 7. State Management, Auto-Save, & Storage Adapter

Untuk mendukung perpindahan mulus antara penyimpanan lokal (*IndexedDB*) dan server (*MySQL*) melalui konfigurasi lingkungan (`NEXT_PUBLIC_STORAGE_MODE=local | mysql`), aplikasi memakai pola **Storage Adapter**:

1. **Zustand Store (`useEditorStore`):** Menyimpan state proyek aktif di memori agar interaksi 60 FPS tidak terhambat I/O database.
2. **Undo/Redo Terkontrol (`zundo`):** Pencatatan *snapshot* di-*pause* saat pengguna sedang menggeser objek (`onPointerDown`) dan hanya di-*commit* saat dilepas (`onPointerUp`), dibatasi maksimal 50 langkah.
3. **Debounced Auto-Save:** Setiap perubahan state memicu *debounce* 1000 ms menuju `storageAdapter.saveProject(snapshot)`:
   * Jika mode `local`: menulis ke IndexedDB (*Dexie.js*) secara asinkron.
   * Jika mode `mysql`: mengirim `PUT /api/projects/:id` dengan `AbortController` agar permintaan lama dibatalkan jika ada perubahan baru.
4. **Thumbnail Generator:** Setiap *auto-save* signifikan (maksimal sekali tiap 15 detik), kanvas menangkap pratinjau kecil (`320x180` WebP kualitas `0.6`, ≤ 30 KB) untuk disimpan pada `thumbnail_blob`.

---

## 8. Keamanan, Performa, & Strategi Deployment

### Keamanan Aplikasi & Database
* **Parameterized Queries:** Drizzle ORM menggunakan *prepared statements* secara default untuk mencegah *SQL Injection* pada MySQL.
* **Proteksi Impor `.json`:** Validasi Zod di sisi *client* dan *server* menolak properti ilegal (`__proto__`, `constructor`, `prototype`), membatasi ukuran maksimal 5 MB, serta melakukan *clamping* seluruh angka dimensi ke rentang `param_schema`.
* **Content Security Policy (CSP):** Dikonfigurasi di `next.config.ts` agar hanya mengizinkan skrip, gaya, dan koneksi ke `'self'`, mendukung prinsip *zero-telemetry*.

### Strategi Deployment (Open-Source & Self-Hosted)
* **Build Standalone:** `next.config.ts` mengaktifkan `output: 'standalone'` untuk menghasilkan *image* Docker berukuran kecil.
* **Docker Compose:** Menyediakan satu berkas `docker-compose.yml` berisi layanan `rekaruang-web` (Next.js) dan `rekaruang-db` (MySQL 8.0) lengkap dengan skrip *auto-migration* dan *seeding* katalog aset saat pertama kali dijalankan.
* **Environment Variables Utama:**
  * `DATABASE_URL="mysql://user:password@rekaruang-db:3306/rekaruang"`
  * `NEXT_PUBLIC_STORAGE_MODE="local"` (default tanpa server) atau `"mysql"` (untuk instalasi *self-hosted* dengan MySQL).

---

*Copyright (c) 2026 Hizbullah Hasan Ibrahim. Dokumen SDD RekaRuang v1.0.*