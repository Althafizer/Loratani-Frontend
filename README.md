# Loratani Frontend

Aplikasi web Loratani untuk petani padi: mencatat kondisi zona tanam dan menerima rekomendasi AI.
Dibuat dengan SvelteKit 3, Svelte 5, TypeScript, dan Tailwind CSS 4.

## Menjalankan

```sh
npm install
cp .env.example .env
npm run dev
```

| Variabel              | Default                                  | Keterangan                                                                     |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `LORATANI_API_URL`    | `https://loratani-api.teknohole.com/api` | Alamat backend. Lokal: `http://localhost:8000/api`                             |
| `LORATANI_DEVICE_URL` | `https://simulator.rbwtech.io/keadaan`   | Keadaan terakhir alat di sawah. Sekarang dari simulator di repo `loratani-iot` |

Dengan nilai default, akun dan data yang dibuat saat pengembangan masuk ke server online.

## Mode demo

```sh
npm install
npm run demo
```

Menjalankan aplikasi dengan data contoh, tanpa backend, database, `.env`, atau internet (kecuali citra peta dan prakiraan hujan, yang diambil langsung dari BMKG). Data ada di memori dan kembali ke awal setiap dijalankan. Hentikan `npm run dev` dulu, karena Vite hanya mengizinkan satu dev server per folder.

| Akun                  | Kata sandi  | Isi                                                 |
| --------------------- | ----------- | --------------------------------------------------- |
| `petani@contoh.id`    | `demo12345` | Dua musim, lima zona, riwayat ukur, dan rekomendasi |
| `moderator@contoh.id` | `demo12345` | Panel admin dengan hak terbatas                     |
| `admin@contoh.id`     | `demo12345` | Panel admin                                         |

Rekomendasi bertanda "(contoh)" adalah teks tetap, bukan hasil AI. Datanya ada di `demo/data.ts`, dan tiruan backend di `demo/backend.ts`. Saat endpoint backend berubah, tiruannya perlu ikut diubah.

## Pemeriksaan

```sh
npm run check
npm run lint
npm test
npm run build
```

## Cara kerja

Browser tidak memanggil backend secara langsung:

```text
Browser -> server SvelteKit -> backend Loratani -> service AI
```

- Token login disimpan di cookie `httpOnly`. `src/hooks.server.ts` memeriksa dan memperbaruinya di setiap request.
- `src/lib/server/api.ts` memanggil backend. `src/lib/server/session.ts` mengurus session dan panggilan sebagai user.
- Halaman di `src/routes/(app)` dan `src/routes/(admin)` wajib login. Halaman di `src/routes/(auth)` hanya untuk yang belum login.
- Peta batas zona memakai Leaflet dan citra satelit Esri World Imagery (`src/lib/components/ZoneMap.svelte`). Luas dihitung ulang di server dari titik batasnya.
- Lokasi zona dipilih dari daftar wilayah milik backend (`/regional/*`, lewat `src/routes/(app)/wilayah`). Yang disimpan hanya namanya, dan backend meneruskannya ke AI. Bila daftarnya gagal dimuat, lokasi bisa diketik.
- Setelah catatan kondisi disimpan, server meminta rekomendasi ke AI. Backend tidak menyimpan status permintaan itu, jadi waktunya diingat di cookie (`src/lib/server/ai.ts`) dan halaman memuat ulang data sampai hasilnya ada. Lewat 3 menit dianggap gagal dan bisa dicoba lagi.
- Tanda "Sudah dilakukan" dan "Tidak cocok" disimpan di browser (`src/lib/marks.svelte.ts`) sampai backend menyediakan tempatnya.
- Data tanah diketik petani, atau diisi alat yang tersambung ke petaknya. Bentuknya ada di `Soil` (`src/lib/types.ts`).
- Pasangan petak dan alat disimpan backend (`/zones/{id}/device-node`), sedangkan angka dan masalah terakhirnya dibaca server dari `LORATANI_DEVICE_URL` (`src/lib/server/device.ts`). Keduanya dicocokkan lewat `simulator_id`. Bila layanan itu mati, halaman lain tetap jalan.
- Langkah perbaikan tiap kode masalah ada di `src/lib/server/masalah.json`, salinan `masalah.json` dari repo `loratani-iot`.
- Gambar sawah adalah SVG isometrik yang dihitung di server dari batas petak, umur tanaman, dan catatan terakhir. Kameranya di `src/lib/iso.ts`; gambarnya di `field-scene.ts` (semua petak), `plot-block.ts` (tugas utama), dan `plot-scene.ts` (halaman petak).
- Prakiraan hujan diambil browser langsung dari BMKG tanpa kunci (`src/lib/cuaca.ts`), satu permintaan per desa. Kode desanya dicari dari nama wilayah zona, dan "Sumber: BMKG" wajib tetap tampil.
- Formulir kondisi tampil per langkah (`ConditionForm.svelte`, aturannya di `src/lib/condition-steps.ts`); tanpa JavaScript menjadi satu halaman. Isian yang belum terkirim disimpan di `sessionStorage`.
- Ukuran huruf disimpan di `localStorage` dan dipasang di `src/app.html` sebelum halaman digambar, jadi ukuran huruf ditulis dalam `rem`.
- Panel admin ada di `/admin`, untuk peran admin dan moderator. Baru mengurus akun.
- Umur tanaman (HST) dihitung dari tanggal tanam musim sampai hari ini di WIB, dan berhenti di tanggal panen zona.
