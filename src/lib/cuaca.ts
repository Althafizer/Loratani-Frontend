import { formatShort } from './date.ts';
import { REGION_LEVELS, type Region, type RegionNames } from './region.ts';

/**
 * Prakiraan hujan BMKG, dipanggil langsung dari browser. Datanya terbuka dan tanpa kunci; BMKG
 * mewajibkan sumbernya ditampilkan. Tidak ada jumlah hujan (mm) dan tidak ada peluang (%), jadi
 * keduanya tidak boleh ditulis di halaman.
 *
 * Isinya contoh cuaca pada satu jam, berjarak 3 jam, BUKAN jendela 3 jam. Jam contohnya bergeser
 * menurut kapan data diminta: dari analisis yang sama, 12.22.02.2003 pernah berisi hujan jam 13 lalu,
 * 11 menit kemudian, berawan jam 14. Karena itu halaman hanya menyebut bagian hari, tanpa jam mulai
 * dan selesai hujan, dan yang kering disebut "kemungkinan". Bagian harinya ditulis sebagai rentang
 * kasar, supaya kedua susunan jam itu menghasilkan kalimat yang sama.
 */

const JAM_MS = 3_600_000;
/** Untuk seluruh rangkaian permintaan (empat daftar wilayah lalu BMKG), bukan untuk masing-masing. */
const BATAS_WAKTU_MS = 25_000;
/**
 * Lewat dari ini halaman memberi tanda bahwa prakiraannya sudah lama. BMKG membuat prakiraan tiap
 * 12 jam dan menerbitkannya belakangan, jadi umur 12 jam masih wajar untuk data terbaru.
 */
export const UMUR_LAMA_JAM = 18;

export type Hujan = 'ringan' | 'sedang' | 'lebat' | 'petir';

/**
 * Arti kode `weather`. Berbeda dari tabel lama BMKG yang masih banyak beredar (di sana 63 berarti
 * lebat). Terlihat di jawaban nyata 26 Des 2026: 1, 2, 3, 10, 45, 61, 63, 95. Sisanya, termasuk 65,
 * dari salinan tabel resmi di dua repo publik. Teksnya ikut dicocokkan: bila BMKG mengubah arti
 * sebuah kode, kode itu dianggap tidak dikenal. 17 (petir tanpa hujan) sengaja tidak ada di sini.
 */
const KODE: Record<number, [teks: string, hujan: Hujan | null]> = {
	0: ['Cerah', null],
	1: ['Cerah', null],
	2: ['Cerah Berawan', null],
	3: ['Berawan', null],
	4: ['Berawan Tebal', null],
	10: ['Udara Kabur', null],
	45: ['Kabut/Asap', null],
	60: ['Hujan Ringan', 'ringan'],
	61: ['Hujan Ringan', 'ringan'],
	63: ['Hujan Sedang', 'sedang'],
	65: ['Hujan Lebat', 'lebat'],
	95: ['Hujan Petir', 'petir'],
	96: ['Hujan Petir', 'petir'],
	99: ['Hujan Petir', 'petir']
};

/** Lokasi zona tidak lengkap, tidak ada di daftar, atau tidak cocok dengan jawaban BMKG. */
export class LokasiError extends Error {}

/** Nama desanya benar, tetapi dipakai dua desa di kecamatan itu. Petani tidak bisa memperbaikinya. */
export class DesaGandaError extends Error {}

interface Slot {
	/** Jam yang dicontohkan BMKG, dalam milidetik. */
	waktu: number;
	/** Tanggal dan jam di lokasi sawah, bukan di perangkat. */
	tanggal: string;
	jam: number;
	/** `undefined`: kodenya tidak dikenal, jadi hanya `teks` yang boleh ditampilkan. */
	hujan: Hujan | null | undefined;
	teks: string;
}

export interface Prakiraan {
	/** Kode wilayah BMKG, contoh 32.13.08.2003. */
	adm4: string;
	desa: string;
	kecamatan: string;
	/** Kapan BMKG membuat prakiraan ini, dalam milidetik. */
	dibuat: number;
	/** Selisih waktu lokasi dari UTC: 7 (WIB), 8 (WITA), atau 9 (WIT). */
	selisihJam: number;
	slot: Slot[];
}

export interface Hari {
	nama: 'Hari ini' | 'Besok' | 'Lusa';
	/** `lain`: hanya ada kode tidak dikenal. `kosong`: tidak ada data yang masih berlaku. */
	jenis: Hujan | 'tidak' | 'lain' | 'kosong';
	/** Contoh: "Hujan, bisa lebat". */
	kata: string;
	/** Contoh: "siang sampai malam". Kosong bila tidak hujan. */
	bagian: string;
	/** Ada hujan lebat, walau yang tampil sebagai terberat adalah petir. */
	lebat: boolean;
	/** Contoh: "sisa malam ini", bila pagi atau siangnya sudah tidak tercakup data. */
	mulai?: string;
}

/** Prakiraan satu desa, untuk dipakai di luar kartunya. */
export interface HujanDesa {
	desa: string;
	hari: Hari[];
}

/** Yogyakarta ditulis dengan beberapa ejaan: DI, D.I., atau Daerah Istimewa. */
const polos = (nama: string) =>
	nama
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '')
		.replace(/^(daerahistimewa|di)(?=yogyakarta)/, '');

function pecahKabupaten(nama: string) {
	const [, awalan = '', inti] = /^(?:(kabupaten|kab\.?|kota)\s+)?([^]*)$/i.exec(nama.trim())!;
	return { jenis: awalan.slice(0, 3).toLowerCase(), inti: polos(inti) };
}

/**
 * Semua wilayah dengan nama yang sama. Bila ada dua (Kabupaten dan Kota Bogor untuk "Bogor"),
 * jangan ditebak: lebih baik tanpa prakiraan daripada prakiraan tempat lain.
 */
export function cocokkanWilayah(daftar: Region[], nama: string, kabupaten = false) {
	const dicari = pecahKabupaten(nama);
	return daftar.filter(({ name }) => {
		if (!kabupaten) return polos(name) === polos(nama);
		const { jenis, inti } = pecahKabupaten(name);
		return inti === dicari.inti && (!jenis || !dicari.jenis || jenis === dicari.jenis);
	});
}

export const lokasiLengkap = (zona: RegionNames) => REGION_LEVELS.every(({ key }) => zona[key]);

/** Zona dengan kunci yang sama berada di desa yang sama. */
export const kunciDesa = (zona: RegionNames) =>
	REGION_LEVELS.map(({ key }) => polos(zona[key])).join('/');

const SIMPANAN = 'loratani:desa:';

/** Browser bisa menolak penyimpanan; kodenya lalu dicari ulang. */
function simpanan(kunci: string, kode?: string | null): string | null {
	try {
		if (kode === null) localStorage.removeItem(SIMPANAN + kunci);
		else if (kode) localStorage.setItem(SIMPANAN + kunci, kode);
		return localStorage.getItem(SIMPANAN + kunci);
	} catch {
		return null;
	}
}

async function cariKode(zona: RegionNames, signal: AbortSignal): Promise<string> {
	let kode = '';
	for (const { key } of REGION_LEVELS) {
		const jawaban = await fetch(`/wilayah/${key}${kode && `?induk=${kode}`}`, {
			headers: { accept: 'application/json' },
			redirect: 'error',
			signal
		});
		if (!jawaban.ok) throw new Error(`Daftar ${key} menjawab ${jawaban.status}`);
		const daftar = (await jawaban.json()) as Region[];
		// Daftar kosong berarti layanannya bermasalah, bukan lokasinya yang salah.
		if (daftar.length === 0) throw new Error(`Daftar ${key} kosong`);
		const [wilayah, kembar] = cocokkanWilayah(daftar, zona[key], key === 'kabupaten');
		if (kembar && key === 'desa') throw new DesaGandaError('Nama desa dipakai dua kali');
		if (!wilayah || kembar) throw new LokasiError(`${key} tidak ditemukan`);
		kode = wilayah.code;
	}
	return kode;
}

function objek(nilai: unknown): Record<string, unknown> {
	if (typeof nilai !== 'object' || nilai === null) throw new Error('Bentuk jawaban BMKG berubah');
	return nilai as Record<string, unknown>;
}

function teks(nilai: unknown, pola = /\S/): string {
	if (typeof nilai !== 'string' || nilai.length > 100 || !pola.test(nilai)) {
		throw new Error('Isi jawaban BMKG tidak dikenal');
	}
	return nilai;
}

function waktu(nilai: string): number {
	const hasil = Date.parse(nilai);
	if (Number.isNaN(hasil)) throw new Error('Waktu di jawaban BMKG tidak valid');
	return hasil;
}

/** Teks BMKG yang ditampilkan apa adanya. Yang bukan nama cuaca pendek tidak boleh ikut tampil. */
const namaCuaca = (teks: string) =>
	/^\p{L}[\p{L} /-]{2,29}$/u.test(teks) ? teks : 'Cuaca tidak dikenal';

/** Memeriksa jawaban BMKG. Satu bagian saja yang aneh membuat seluruhnya ditolak. */
export function bacaPrakiraan(jawaban: unknown, adm4: string): Prakiraan {
	const { lokasi, data } = objek(jawaban);
	const tempat = objek(lokasi);
	if (tempat.adm4 !== adm4) throw new LokasiError('BMKG menjawab untuk desa lain');
	const mentah = objek(objek(data)[0]).cuaca;
	if (!Array.isArray(mentah) || !mentah.every(Array.isArray)) {
		throw new Error('Bentuk jawaban BMKG berubah');
	}

	let selisihJam = 0;
	let dibuat = 0;
	const slot = (mentah as unknown[][]).flat().map((isi): Slot => {
		const s = objek(isi);
		const mulai = waktu(teks(s.datetime, /^\d{4}-\d\d-\d\dT\d\d:00:00Z$/));
		const lokal = teks(s.local_datetime, /^\d{4}-\d\d-\d\d \d\d:00:00$/);
		const selisih = (waktu(lokal.replace(' ', 'T') + 'Z') - mulai) / JAM_MS;
		if (![7, 8, 9].includes(selisih) || (selisihJam && selisih !== selisihJam)) {
			throw new Error('Zona waktu jawaban BMKG tidak dikenal');
		}
		selisihJam = selisih;
		// `analysis_date` adalah UTC walau tanpa huruf Z: nilainya sama untuk WIB, WITA, dan WIT.
		dibuat = waktu(teks(s.analysis_date, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/) + 'Z');
		if (!Number.isInteger(s.weather)) throw new Error('Kode cuaca BMKG tidak valid');
		const deskripsi = teks(s.weather_desc).trim();
		const arti = KODE[s.weather as number];
		return {
			waktu: mulai,
			tanggal: lokal.slice(0, 10),
			jam: Number(lokal.slice(11, 13)),
			hujan: arti && polos(arti[0]) === polos(deskripsi) ? arti[1] : undefined,
			teks: namaCuaca(deskripsi)
		};
	});
	if (slot.length === 0) throw new Error('Prakiraan BMKG kosong');
	return {
		adm4,
		desa: teks(tempat.desa),
		kecamatan: teks(tempat.kecamatan),
		dibuat,
		selisihJam,
		slot: slot.sort((a, b) => a.waktu - b.waktu)
	};
}

async function unduh(zona: RegionNames, kode: string, signal: AbortSignal): Promise<Prakiraan> {
	const adm4 = /^(\d\d)(\d\d)(\d\d)(\d{4})$/.exec(kode)?.slice(1).join('.');
	if (!adm4) throw new LokasiError('Kode desa tidak valid');
	// Alamat lama (api.bmkg.go.id) mengalihkan tanpa izin CORS, jadi gagal di browser.
	const jawaban = await fetch(`https://www.bmkg.go.id/publik/cuaca/${adm4}`, {
		credentials: 'omit',
		referrerPolicy: 'no-referrer',
		signal
	});
	if (jawaban.status === 404) throw new LokasiError('Desa tidak ada di BMKG');
	if (!jawaban.ok) throw new Error(`BMKG menjawab ${jawaban.status}`);
	const hasil = bacaPrakiraan(await jawaban.json(), adm4);
	if (polos(hasil.desa) !== polos(zona.desa) || polos(hasil.kecamatan) !== polos(zona.kecamatan)) {
		throw new LokasiError('Nama desa di BMKG berbeda dengan zona');
	}
	return hasil;
}

async function ambil(zona: RegionNames, kunci: string): Promise<Prakiraan> {
	const signal = AbortSignal.timeout(BATAS_WAKTU_MS);
	const tersimpan = simpanan(kunci);
	if (tersimpan) {
		try {
			return await unduh(zona, tersimpan, signal);
		} catch (err) {
			// Kode simpanan bisa rusak atau usang. Cari ulang dulu sebelum menyalahkan lokasi petani.
			if (!(err instanceof LokasiError)) throw err;
			simpanan(kunci, null);
		}
	}
	const kode = await cariKode(zona, signal);
	const hasil = await unduh(zona, kode, signal);
	simpanan(kunci, kode);
	return hasil;
}

const ingatan = new Map<string, { saat: number; janji: Promise<Prakiraan> }>();

/**
 * Prakiraan untuk desa sebuah zona. Zona yang sedesa berbagi satu permintaan selama satu jam,
 * sama dengan lama cache dari BMKG. Bila pembaruan gagal, prakiraan sebelumnya tetap dipakai dan
 * panggilan berikutnya mencoba lagi.
 */
export function prakiraanZona(zona: RegionNames, kini = Date.now()): Promise<Prakiraan> {
	const kunci = kunciDesa(zona);
	const lama = ingatan.get(kunci);
	if (lama && kini - lama.saat < JAM_MS) return lama.janji;
	const janji = ambil(zona, kunci).catch((err: unknown) => {
		console.error('Prakiraan hujan gagal', err);
		if (!lama) {
			ingatan.delete(kunci);
			throw err;
		}
		ingatan.set(kunci, lama);
		return lama.janji;
	});
	ingatan.set(kunci, { saat: kini, janji });
	return janji;
}

/** Untuk tombol "Coba lagi": permintaan berikutnya selalu dikirim. */
export const lupakanPrakiraan = (zona: RegionNames) => void ingatan.delete(kunciDesa(zona));

/** Bila desanya lebih dari ini, sisanya baru diminta ke BMKG setelah petani menekan tombolnya. */
export const DESA_LANGSUNG = 3;

/** Prakiraan tiap desa untuk ringkasan, bacaan, dan pesan WhatsApp. Desa yang gagal dilewati. */
export async function hujanZona(zona: RegionNames[], kini = Date.now()): Promise<HujanDesa[]> {
	const desa = new Map(zona.filter(lokasiLengkap).map((z) => [kunciDesa(z), z]));
	const hasil = await Promise.allSettled(
		[...desa.values()].slice(0, DESA_LANGSUNG).map(async (z) => ({
			desa: z.desa,
			hari: ringkasHujan(await prakiraanZona(z, kini), kini)
		}))
	);
	return hasil.flatMap((h) => (h.status === 'fulfilled' ? [h.value] : []));
}

/** Menurut sebutan sehari-hari: jam 10 pagi, jam 2 siang, jam 6 sore. */
const BAGIAN = ['dini hari', 'pagi', 'siang', 'sore', 'malam'];
const bagianKe = (jam: number) => (jam < 4 ? 0 : jam < 11 ? 1 : jam < 15 ? 2 : jam < 19 ? 3 : 4);

const daftarKata = new Intl.ListFormat('id');

function kapan(slot: Slot[]): string {
	const rentang: [awal: number, akhir: number][] = [];
	for (const { jam } of slot) {
		const bagian = bagianKe(jam);
		const terakhir = rentang.at(-1);
		// Satu bagian yang kosong di tengah bisa hanya karena jam contohnya bergeser.
		if (terakhir && bagian - terakhir[1] <= 2) terakhir[1] = bagian;
		else rentang.push([bagian, bagian]);
	}
	return daftarKata.format(
		rentang.map(([awal, akhir]) =>
			akhir - awal === 4
				? 'hampir sepanjang hari'
				: awal === akhir
					? BAGIAN[awal]
					: `${BAGIAN[awal]} sampai ${BAGIAN[akhir]}`
		)
	);
}

/**
 * Bagian hari ini yang tercakup data. BMKG hanya mengirim sisa hari ini, jadi "tidak hujan" tidak
 * boleh terbaca seolah berlaku sejak pagi.
 */
function sisaHari({ waktu, jam }: Slot, kini: number, selisihJam: number): string | undefined {
	if (waktu - kini >= 3 * JAM_MS) return `mulai ${BAGIAN[bagianKe(jam)]} ini`;
	const sekarang = new Date(kini + selisihJam * JAM_MS).getUTCHours();
	return sekarang <= 7 ? undefined : sekarang < 19 ? 'sisa hari ini' : 'sisa malam ini';
}

const URUTAN: Hujan[] = ['petir', 'lebat', 'sedang', 'ringan'];
const KATA: Record<Hujan, string> = {
	ringan: 'Hujan ringan',
	sedang: 'Hujan',
	lebat: 'Hujan lebat',
	petir: 'Hujan petir'
};

/** Hujan yang beratnya berubah-ubah tidak boleh terbaca seolah lebat sepanjang waktu itu. */
function kataHujan(ada: Set<Hujan | null | undefined>, terberat: Hujan): string {
	if (URUTAN.filter((jenis) => ada.has(jenis)).length === 1) return KATA[terberat];
	const bisa = [ada.has('lebat') && 'lebat', ada.has('petir') && 'berpetir'].filter(Boolean);
	return bisa.length ? `Hujan, bisa ${bisa.join(' dan ')}` : 'Hujan';
}

/** Ringkasan hari ini, besok, dan lusa menurut tanggal di lokasi sawah. */
export function ringkasHujan({ slot, selisihJam }: Prakiraan, kini = Date.now()): Hari[] {
	// Contoh jam 14 hanya bercerita tentang jam 14 itu, jadi pukul 15.00 sudah lewat.
	const tersisa = slot.filter((s) => s.waktu + JAM_MS > kini);
	return (['Hari ini', 'Besok', 'Lusa'] as const).map((nama, i): Hari => {
		const tanggal = new Date(kini + (selisihJam + i * 24) * JAM_MS).toISOString().slice(0, 10);
		const hari = tersisa.filter((s) => s.tanggal === tanggal);
		const ada = new Set(hari.map(({ hujan }) => hujan));
		const terberat = URUTAN.find((jenis) => ada.has(jenis));
		const asing = hari.filter(({ hujan }) => hujan === undefined);
		const lebat = ada.has('lebat');

		if (terberat) {
			const kata = kataHujan(ada, terberat) + (asing.length ? `, juga ${asing[0].teks}` : '');
			const bagian = kapan(hari.filter((s) => s.hujan));
			return { nama, jenis: terberat, kata, bagian, lebat };
		}
		if (asing.length) {
			return { nama, jenis: 'lain', kata: asing[0].teks, bagian: kapan(asing), lebat };
		}
		const kosong = { nama, bagian: '', lebat };
		if (hari.length === 0) return { ...kosong, jenis: 'kosong', kata: 'Belum ada data' };
		const mulai = i === 0 ? sisaHari(hari[0], kini, selisihJam) : undefined;
		return { ...kosong, jenis: 'tidak', kata: 'Kemungkinan tidak hujan', mulai };
	});
}

const kapital = (teks: string) => teks[0].toUpperCase() + teks.slice(1);

function kalimatHari({ nama, jenis, kata, bagian, mulai }: Hari): string {
	if (jenis === 'lain') return `${nama} ${bagian}: ${kata}`;
	if (jenis === 'tidak') {
		return `${mulai ? kapital(mulai) : nama} kemungkinan tidak hujan`;
	}
	const [pokok, ...sisa] = kata.split(', ');
	return [`${nama} kemungkinan ${pokok.toLowerCase()} ${bagian}`, ...sisa].join(', ');
}

const berisi = (hari: Hari[]) => hari.filter(({ jenis }) => jenis !== 'kosong');

/** Hari hujan sesudah hari yang disebut di judul. */
const hujanBerikutnya = (hari: Hari[]) =>
	berisi(hari)
		.slice(1)
		.filter(({ jenis }) => jenis !== 'tidak');

/** Jawaban sekali lirik: hujan atau tidak, dan kapan. Kosong bila datanya sudah habis. */
export function judulHujan(hari: Hari[]): string {
	const utama = berisi(hari).at(0);
	if (!utama) return '';
	if (!hari.every(({ jenis }) => jenis === 'tidak')) return kalimatHari(utama);
	const awal = utama.mulai?.startsWith('mulai') ? `${kapital(utama.mulai)} sampai` : 'Sampai';
	return `${awal} lusa kemungkinan tidak hujan`;
}

/**
 * Satu baris untuk Beranda: hujan hari ini, atau besok. Kosong bila keduanya kering. Rinciannya di
 * tab Hujan. Nama desa hanya ditulis bila petaknya di beberapa desa.
 */
export function barisHujan(daftar: HujanDesa[]): string {
	for (const i of [0, 1]) {
		const basah = daftar.find(({ hari }) => URUTAN.includes(hari[i].jenis as Hujan));
		if (!basah) continue;
		const { nama, jenis, bagian, lebat } = basah.hari[i];
		const waktu = i === 0 && BAGIAN.includes(bagian) ? `${kapital(bagian)} ini` : nama;
		const tempat = daftar.length > 1 ? ` di ${basah.desa}` : '';
		return `${waktu}${tempat} bisa ${KATA[lebat ? 'lebat' : (jenis as Hujan)].toLowerCase()}`;
	}
	return '';
}

/** Kalimat kecil di bawah judul yang kering: kapan hujan berikutnya. */
export function rincianHujan(hari: Hari[]): string {
	const susulan = hujanBerikutnya(hari).at(0);
	return susulan && berisi(hari)[0].jenis === 'tidak' ? `${kalimatHari(susulan)}.` : '';
}

/**
 * Satu-satunya saran pertanian di modul ini (IRRI 2007): jangan memberi N susulan bila diperkirakan
 * hujan lebat. Harinya selalu disebut, karena judulnya bisa berkata hari ini kering.
 */
export function saranUrea(hari: Hari[]): string {
	const lebat = hari.filter((h) => h.lebat).map(({ nama }) => nama.toLowerCase());
	if (lebat.length === 0) return '';
	return `Saran umum: tunda dulu pupuk urea, ${daftarKata.format(lebat)} bisa hujan lebat.`;
}

/**
 * Untuk dibacakan atau dikirim: semua hari hujan dan saran urea. "Hari ini" mengikuti waktu kalimat
 * dibuat, jadi pesan yang dibaca belakangan harus memuat tanggalnya. Kosong bila datanya sudah habis.
 */
export function kalimatHujan(hari: Hari[]): string {
	const judul = judulHujan(hari);
	if (!judul) return '';
	const kalimat = [
		judul[0].toLowerCase() + judul.slice(1),
		...hujanBerikutnya(hari).map(kalimatHari)
	];
	return `Menurut BMKG, ${kalimat.join('. ')}. ${saranUrea(hari)}`.trim();
}

/** Contoh: "26 Des, jam 07.00 WIB", menurut waktu di lokasi sawah. */
export function waktuDibuat({ dibuat, selisihJam }: Prakiraan): string {
	const lokal = new Date(dibuat + selisihJam * JAM_MS).toISOString();
	const zona = { 7: 'WIB', 8: 'WITA', 9: 'WIT' }[selisihJam];
	return `${formatShort(lokal.slice(0, 10))}, jam ${lokal.slice(11, 16).replace(':', '.')} ${zona}`;
}
