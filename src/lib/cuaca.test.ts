/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import {
	bacaPrakiraan,
	barisHujan,
	hujanZona,
	cocokkanWilayah,
	DesaGandaError,
	judulHujan,
	kalimatHujan,
	LokasiError,
	lupakanPrakiraan,
	prakiraanZona,
	rincianHujan,
	ringkasHujan,
	saranUrea,
	waktuDibuat
} from './cuaca.ts';

interface SlotBmkg {
	datetime: string;
	local_datetime: string;
	weather: number;
	weather_desc: string;
	analysis_date: string;
}
interface JawabanBmkg {
	lokasi: Record<string, unknown>;
	data: { cuaca: SlotBmkg[][] }[];
}

/** Jawaban nyata 26 Des 2026 (WIB dan WIT), dipotong ke bagian yang dibaca. */
const contoh = () =>
	JSON.parse(
		readFileSync(new URL('./cuaca.contoh.json', import.meta.url), 'utf8')
	) as JawabanBmkg[];
const BINONG = '32.13.08.2003';
const wib = (waktu: string) => Date.parse(`${waktu}:00+07:00`);

/** Jawaban Binong dengan kode cuaca diganti; selain yang disebut dibuat berawan. */
function tiruan(kode: Record<string, [weather: number, weather_desc: string]>): JawabanBmkg {
	const [binong] = contoh();
	for (const slot of binong.data[0].cuaca.flat()) {
		[slot.weather, slot.weather_desc] = kode[slot.local_datetime.slice(8, 13)] ?? [3, 'Berawan'];
	}
	return binong;
}
const ringkas = (jawaban: JawabanBmkg, kini: number, adm4 = BINONG) =>
	ringkasHujan(bacaPrakiraan(jawaban, adm4), kini);

test('jawaban nyata WIB: petir siang, besok hujan ringan', () => {
	const hari = ringkas(contoh()[0], wib('2026-12-26T13:10'));
	assert.deepEqual(
		hari.map(({ nama, kata, bagian }) => [nama, kata, bagian]),
		[
			['Hari ini', 'Hujan petir', 'siang'],
			['Besok', 'Hujan ringan', 'siang'],
			['Lusa', 'Hujan ringan', 'pagi sampai siang']
		]
	);
	assert.equal(judulHujan(hari), 'Hari ini kemungkinan hujan petir siang');
	assert.equal(rincianHujan(hari), '');
	assert.equal(
		kalimatHujan(hari),
		'Menurut BMKG, hari ini kemungkinan hujan petir siang. Besok kemungkinan hujan ringan siang. ' +
			'Lusa kemungkinan hujan ringan pagi sampai siang.'
	);
	// Petir bukan berarti lebat, jadi saran pupuk tidak boleh muncul.
	assert.equal(saranUrea(hari), '');
});

test('jawaban nyata WIT: tanggal dan jam mengikuti lokasi, bukan perangkat', () => {
	const nasem = bacaPrakiraan(contoh()[1], '93.01.01.2001');
	assert.equal(nasem.selisihJam, 9);
	assert.equal(waktuDibuat(nasem), '26 Des, jam 09.00 WIT');
	// 22.30 WIB tanggal 26 sudah 00.30 WIT tanggal 27.
	const hari = ringkasHujan(nasem, wib('2026-12-26T22:30'));
	assert.equal(hari[0].kata, 'Hujan ringan');
	assert.equal(hari[0].bagian, 'dini hari sampai pagi');
	assert.equal(hari[2].jenis, 'kosong');
	assert.equal(hari[2].kata, 'Belum ada data');
});

// Contoh BMKG berlaku pada satu jam dan jamnya bergeser menurut kapan data diminta. Rentang seperti
// "jam 13 sampai 16" pernah terbantah oleh jawaban BMKG berikutnya, yang berawan pada jam 14.
test('tidak ada jam hujan di kalimat mana pun', () => {
	const lebat = tiruan({ '26 14': [65, 'Hujan Lebat'], '27 11': [61, 'Hujan Ringan'] });
	for (const jawaban of [contoh()[0], lebat]) {
		const hari = ringkas(jawaban, wib('2026-12-26T13:10'));
		const semua = [judulHujan(hari), rincianHujan(hari), saranUrea(hari), kalimatHujan(hari)];
		for (const { kata, bagian } of hari) semua.push(kata, bagian);
		assert.doesNotMatch(semua.join(' '), /\d/);
	}
});

test('contoh yang jamnya sudah lewat tidak dihitung', () => {
	assert.equal(ringkas(contoh()[0], wib('2026-12-26T14:59'))[0].jenis, 'petir');
	const sesudah = ringkas(contoh()[0], wib('2026-12-26T15:00'));
	assert.equal(sesudah[0].jenis, 'tidak');
	assert.equal(sesudah[0].kata, 'Kemungkinan tidak hujan');
	assert.equal(judulHujan(sesudah), 'Sisa hari ini kemungkinan tidak hujan');
	assert.equal(rincianHujan(sesudah), 'Besok kemungkinan hujan ringan siang.');
});

test('hari pertama tinggal satu contoh, lalu habis', () => {
	const jawaban = tiruan({ '27 11': [61, 'Hujan Ringan'] });
	jawaban.data[0].cuaca[0] = jawaban.data[0].cuaca[0].slice(-1);
	const hari = ringkas(jawaban, wib('2026-12-26T21:00'));
	assert.equal(judulHujan(hari), 'Sisa malam ini kemungkinan tidak hujan');
	jawaban.data[0].cuaca.shift();
	const habis = ringkas(jawaban, wib('2026-12-26T23:30'));
	assert.equal(habis[0].kata, 'Belum ada data');
	assert.equal(judulHujan(habis), 'Besok kemungkinan hujan ringan siang');
});

test('hujan lewat tengah malam dibagi menurut tanggalnya', () => {
	const hari = ringkas(
		tiruan({ '26 23': [63, 'Hujan Sedang'], '27 02': [63, 'Hujan Sedang'] }),
		wib('2026-12-26T13:00')
	);
	assert.deepEqual([hari[0].bagian, hari[1].bagian], ['malam', 'dini hari']);
	assert.equal(judulHujan(hari), 'Hari ini kemungkinan hujan malam');
});

test('hujan seharian tidak menjadi daftar panjang', () => {
	const jam = ['02', '05', '08', '11', '14', '17', '20', '23'];
	const hari = ringkas(
		tiruan(Object.fromEntries(jam.map((j) => [`27 ${j}`, [61, 'Hujan Ringan']]))),
		wib('2026-12-26T13:00')
	);
	assert.equal(rincianHujan(hari), 'Besok kemungkinan hujan ringan hampir sepanjang hari.');
});

test('hujan lebat dan berat yang berubah-ubah', () => {
	const hari = ringkas(
		tiruan({
			'26 14': [65, 'Hujan Lebat'],
			'27 11': [61, 'Hujan Ringan'],
			'27 14': [65, 'Hujan Lebat'],
			'27 20': [95, 'Hujan Petir'],
			'28 08': [61, 'Hujan Ringan'],
			'28 11': [63, 'Hujan Sedang']
		}),
		wib('2026-12-26T13:00')
	);
	assert.deepEqual(
		hari.map(({ kata, lebat }) => [kata, lebat]),
		[
			['Hujan lebat', true],
			['Hujan, bisa lebat dan berpetir', true],
			['Hujan', false]
		]
	);
	assert.equal(hari[1].bagian, 'siang sampai malam');
	assert.equal(
		judulHujan(hari.slice(1)),
		'Besok kemungkinan hujan siang sampai malam, bisa lebat dan berpetir'
	);
	assert.equal(
		saranUrea(hari),
		'Saran umum: tunda dulu pupuk urea, hari ini dan besok bisa hujan lebat.'
	);
});

test('hujan lebat yang datang belakangan selalu disebut beserta harinya', () => {
	const kasus: [kode: Parameters<typeof tiruan>[0], saran: string, kalimat: string][] = [
		[
			{ '28 14': [65, 'Hujan Lebat'] },
			'Saran umum: tunda dulu pupuk urea, lusa bisa hujan lebat.',
			'Menurut BMKG, sisa hari ini kemungkinan tidak hujan. Lusa kemungkinan hujan lebat siang.'
		],
		[
			{ '26 14': [61, 'Hujan Ringan'], '27 14': [65, 'Hujan Lebat'] },
			'Saran umum: tunda dulu pupuk urea, besok bisa hujan lebat.',
			'Menurut BMKG, hari ini kemungkinan hujan ringan siang. Besok kemungkinan hujan lebat siang.'
		],
		[
			{ '27 11': [61, 'Hujan Ringan'], '28 14': [65, 'Hujan Lebat'] },
			'Saran umum: tunda dulu pupuk urea, lusa bisa hujan lebat.',
			'Menurut BMKG, sisa hari ini kemungkinan tidak hujan. Besok kemungkinan hujan ringan siang. Lusa kemungkinan hujan lebat siang.'
		]
	];
	for (const [kode, saran, kalimat] of kasus) {
		const hari = ringkas(tiruan(kode), wib('2026-12-26T13:00'));
		assert.equal(saranUrea(hari), saran);
		assert.equal(kalimatHujan(hari), `${kalimat} ${saran}`);
	}
});

test('tiga hari kering', () => {
	const hari = ringkas(tiruan({}), wib('2026-12-26T13:00'));
	assert.equal(judulHujan(hari), 'Sampai lusa kemungkinan tidak hujan');
	assert.equal(rincianHujan(hari), '');
	assert.equal(kalimatHujan(hari), 'Menurut BMKG, sampai lusa kemungkinan tidak hujan.');
	// Subuh, tetapi contoh pertama baru siang: paginya tidak boleh ikut disebut kering.
	const subuh = ringkas(tiruan({}), wib('2026-12-26T05:00'));
	assert.equal(judulHujan(subuh), 'Mulai siang ini sampai lusa kemungkinan tidak hujan');
});

// BMKG memberi dua susunan jam bergantian untuk prakiraan yang sama.
test('dua susunan jam contoh menghasilkan kalimat yang sama', () => {
	const bagian = (...jam: number[]) => {
		const slot = jam.map((j) => ({
			waktu: Date.UTC(2026, 11, 27, j - 7),
			tanggal: '2026-12-27',
			jam: j,
			hujan: 'ringan' as const,
			teks: 'Hujan Ringan'
		}));
		const prakiraan = { adm4: BINONG, desa: '', kecamatan: '', dibuat: 0, selisihJam: 7, slot };
		return ringkasHujan(prakiraan, wib('2026-12-26T13:00'))[1].bagian;
	};
	assert.equal(bagian(13, 16, 19, 22), 'siang sampai malam');
	assert.equal(bagian(14, 20, 23), 'siang sampai malam');
	// Dua bagian kering di tengah tetap terbaca sebagai dua hujan yang terpisah.
	assert.equal(bagian(7, 22), 'pagi dan malam');
	assert.equal(bagian(14), 'siang');
});

test('baris hujan di kepala beranda hanya untuk hari ini dan besok', () => {
	const baris = (kode: Parameters<typeof tiruan>[0]) => [
		{ desa: 'Binong', hari: ringkas(tiruan(kode), wib('2026-12-26T13:00')) }
	];
	const ringan: [number, string] = [61, 'Hujan Ringan'];
	const sore = baris({ '26 17': [95, 'Hujan Petir'], '27 14': ringan });
	assert.equal(barisHujan(sore), 'Sore ini bisa hujan petir');
	assert.equal(
		barisHujan(baris({ '26 14': ringan, '26 20': ringan })),
		'Hari ini bisa hujan ringan'
	);
	const besok = baris({ '27 14': ringan });
	assert.equal(barisHujan(besok), 'Besok bisa hujan ringan');
	const berat = baris({ '27 14': [65, 'Hujan Lebat'], '27 17': [95, 'Hujan Petir'] });
	assert.equal(barisHujan(berat), 'Besok bisa hujan lebat');
	assert.equal(barisHujan(baris({ '28 14': ringan })), '');
	assert.equal(barisHujan([]), '');
	assert.equal(
		barisHujan([...besok, { ...sore[0], desa: 'Kediri' }]),
		'Sore ini di Kediri bisa hujan petir'
	);
});

test('kode tidak dikenal tampil sebagai teks, tidak dianggap kering', () => {
	const hari = ringkas(
		tiruan({ '26 14': [80, 'Hujan Lokal'], '27 14': [63, 'Hujan Lebat'], '28 14': [17, 'Petir'] }),
		wib('2026-12-26T13:00')
	);
	assert.deepEqual(
		hari.map(({ jenis, kata, lebat }) => [jenis, kata, lebat]),
		// 63 dengan teks yang berbeda dari arti resminya ikut dianggap tidak dikenal.
		[
			['lain', 'Hujan Lokal', false],
			['lain', 'Hujan Lebat', false],
			['lain', 'Petir', false]
		]
	);
	assert.equal(judulHujan(hari), 'Hari ini siang: Hujan Lokal');
});

test('teks asing yang bukan nama cuaca tidak ikut tampil', () => {
	const hari = ringkas(
		tiruan({
			'26 14': [80, 'Hubungi 0812-0000-0000'],
			'27 11': [80, '<b>Hujan</b>'],
			'28 08': [80, 'Hujan Lokal'],
			'28 11': [80, 'Hujan Es'],
			'28 14': [80, 'W'.repeat(31)]
		}),
		wib('2026-12-26T13:00')
	);
	assert.deepEqual(
		hari.map(({ kata }) => kata),
		// Satu teks per hari, supaya kotaknya tidak menjadi panjang.
		['Cuaca tidak dikenal', 'Cuaca tidak dikenal', 'Hujan Lokal']
	);
});

test('data yang sudah habis tidak menghasilkan kalimat', () => {
	const hari = ringkas(contoh()[0], wib('2027-01-02T08:00'));
	assert.deepEqual([judulHujan(hari), rincianHujan(hari), kalimatHujan(hari)], ['', '', '']);
	assert.equal(saranUrea(hari), '');
});

test('jawaban rusak ditolak', () => {
	const rusak: ((jawaban: JawabanBmkg) => unknown)[] = [
		() => null,
		() => 'teks',
		() => ({ error: true, statusCode: 404 }),
		(j) => ({ ...j, data: [] }),
		(j) => ({ ...j, data: [{ cuaca: [] }] }),
		(j) => ({ ...j, data: [{ cuaca: [{}] }] }),
		(j) => ({ ...j, lokasi: { ...j.lokasi, desa: '' } })
	];
	const isi: Partial<Record<keyof SlotBmkg, unknown>>[] = [
		{ weather: '61' },
		{ weather: null },
		{ weather_desc: '' },
		{ weather_desc: 'x'.repeat(101) },
		{ datetime: '2026-12-26 07:00' },
		{ datetime: '2026-13-26T07:00:00Z' },
		{ local_datetime: '2026-12-26 07:00:00' },
		{ local_datetime: '2026-12-26 15:00:00' },
		{ analysis_date: undefined }
	];
	for (const ganti of isi) {
		rusak.push((j) => {
			Object.assign(j.data[0].cuaca[1][0], ganti);
			return j;
		});
	}
	rusak.forEach((ubah, i) => {
		assert.throws(() => bacaPrakiraan(ubah(contoh()[0]), BINONG), Error, `kasus ${i}`);
	});
	assert.throws(() => bacaPrakiraan(contoh()[0], '32.13.08.2002'), LokasiError);
});

test('nama wilayah dicocokkan longgar, tetapi tidak menebak', () => {
	const daftar = ['Kabupaten Bogor', 'Kota Bogor', 'Kabupaten Subang', 'Kabupaten Kotabaru'].map(
		(name, i) => ({ code: String(i), name })
	);
	const cari = (nama: string) =>
		cocokkanWilayah(daftar, nama, true)
			.map(({ code }) => code)
			.join();
	assert.equal(cari('KOTA  bogor'), '1');
	assert.equal(cari('Kab. Bogor'), '0');
	assert.equal(cari('Bogor'), '0,1');
	assert.equal(cari('subang '), '2');
	assert.equal(cari('Kota Subang'), '');
	assert.equal(cari('Kotabaru'), '3');
	const desa = [{ code: '1', name: 'Kota Baru' }];
	assert.equal(cocokkanWilayah(desa, 'kotabaru').length, 1);
	assert.equal(cocokkanWilayah(desa, 'Baru').length, 0);
});

// Bagian jaringan: `fetch` dan `localStorage` ditiru, waktunya dimajukan agar ingatan tiap uji baru.
let kini = Date.now();
let panggilan: string[] = [];
let bmkg: (alamat: string) => Response | Promise<Response> = () => Response.json(contoh()[0]);
let alamatDesa = ['Binong'];
/** Sinyal pembatalan tiap permintaan: semuanya harus satu, supaya batas waktunya untuk keseluruhan. */
let sinyal = new Set<AbortSignal | null | undefined>();
const kode = new Map<string, string>();
Object.assign(globalThis, {
	localStorage: {
		getItem: (kunci: string) => kode.get(kunci) ?? null,
		setItem: (kunci: string, isi: string) => void kode.set(kunci, isi),
		removeItem: (kunci: string) => void kode.delete(kunci)
	},
	fetch: (alamat: string, { signal }: RequestInit) => {
		panggilan.push(alamat);
		sinyal.add(signal);
		if (alamat.startsWith('https:')) return Promise.resolve(alamat).then(bmkg);
		const daftar: Record<string, [code: string, name: string]> = {
			'/wilayah/provinsi': ['32', 'Jawa Barat'],
			'/wilayah/kabupaten?induk=32': ['3213', 'Kabupaten Subang'],
			'/wilayah/kecamatan?induk=3213': ['321308', 'Binong']
		};
		if (alamat === '/wilayah/desa?induk=321308') {
			return Promise.resolve(
				Response.json(alamatDesa.map((name) => ({ code: '3213082003', name })))
			);
		}
		const [code, name] = daftar[alamat];
		return Promise.resolve(Response.json([{ code, name }]));
	}
});
const zona = (desa = 'Binong') => ({
	provinsi: 'Jawa Barat',
	kabupaten: 'Kabupaten Subang',
	kecamatan: 'Binong',
	desa
});

beforeEach(() => {
	kini += 7_200_000;
	panggilan = [];
	kode.clear();
	alamatDesa = ['Binong'];
	sinyal = new Set();
	bmkg = () => Response.json(contoh()[0]);
});

test('zona sedesa berbagi satu permintaan dan kode desa diingat', async () => {
	const [a, b] = [prakiraanZona(zona(), kini), prakiraanZona(zona('BINONG '), kini)];
	assert.equal(a, b);
	assert.equal((await a).desa, 'Binong');
	assert.equal(panggilan.length, 5);
	assert.equal(panggilan[4], `https://www.bmkg.go.id/publik/cuaca/${BINONG}`);
	assert.equal(sinyal.size, 1);

	await prakiraanZona(zona(), kini + 3_600_000);
	assert.equal(panggilan.length, 6);
	// Pembaruan yang gagal tidak menghapus prakiraan yang sudah ada.
	bmkg = () => {
		throw new TypeError('Failed to fetch');
	};
	assert.equal((await prakiraanZona(zona(), kini + 7_200_000)).desa, 'Binong');
	assert.equal(panggilan.length, 7);
	// Kegagalan itu tidak diingat sejam: panggilan berikutnya langsung mencoba lagi.
	bmkg = () => Response.json(contoh()[0]);
	await prakiraanZona(zona(), kini + 7_260_000);
	assert.equal(panggilan.length, 8);
	await prakiraanZona(zona(), kini + 7_320_000);
	assert.equal(panggilan.length, 8);
	// "Coba lagi" selalu mengirim, juga bila data yang baru diterima sudah habis masanya.
	lupakanPrakiraan(zona());
	await prakiraanZona(zona(), kini + 7_320_000);
	assert.equal(panggilan.length, 9);
	kini += 7_320_000;
});

test('kode simpanan yang rusak atau usang dicari ulang sekali', async () => {
	bmkg = (alamat) =>
		alamat.endsWith(BINONG)
			? Response.json(contoh()[0])
			: Response.json({ error: true, statusCode: 404 }, { status: 404 });
	for (const isi of ['sampah', '9999999999', '3213082001']) {
		kini += 7_200_000;
		panggilan = [];
		sinyal = new Set();
		lupakanPrakiraan(zona());
		kode.set('loratani:desa:jawabarat/kabupatensubang/binong/binong', isi);
		assert.equal((await prakiraanZona(zona(), kini)).desa, 'Binong');
		assert.deepEqual([...kode.values()], ['3213082003']);
		assert.equal(
			panggilan.filter((alamat) => alamat.startsWith('https:')).length,
			isi === 'sampah' ? 1 : 2
		);
		assert.equal(sinyal.size, 1);
	}
});

test('dua desa senama di satu kecamatan tidak ditebak dan tidak menyalahkan petani', async () => {
	alamatDesa = ['Kediri', 'KEDIRI'];
	await assert.rejects(prakiraanZona(zona('Kediri'), kini), DesaGandaError);
	assert.ok(!panggilan.some((alamat) => alamat.startsWith('https:')));
});

test('nama tidak cocok atau 404 menjadi kesalahan lokasi dan kodenya dilupakan', async () => {
	alamatDesa = ['Kihiyang'];
	await assert.rejects(prakiraanZona(zona('Kihiyang'), kini), LokasiError);
	assert.equal(kode.size, 0);
	bmkg = () => Response.json({ error: true, statusCode: 404 }, { status: 404 });
	await assert.rejects(prakiraanZona(zona('Kihiyang'), kini), LokasiError);
	await assert.rejects(prakiraanZona(zona('Tidak Ada'), kini), LokasiError);
});

test('putus dan server bermasalah bisa dicoba lagi', async () => {
	alamatDesa = ['Cicadas'];
	bmkg = () => new Response('', { status: 503 });
	await assert.rejects(
		prakiraanZona(zona('Cicadas'), kini),
		(err) => !(err instanceof LokasiError)
	);
	bmkg = () => {
		const jawaban = contoh()[0];
		jawaban.lokasi.desa = 'Cicadas';
		return Response.json(jawaban);
	};
	assert.equal((await prakiraanZona(zona('Cicadas'), kini)).desa, 'Cicadas');
});

test('ejaan Yogyakarta yang berbeda tetap satu provinsi', () => {
	const daftar = [
		{ code: '34', name: 'Daerah Istimewa Yogyakarta' },
		{ code: '33', name: 'Jawa Tengah' }
	];
	for (const nama of ['DI Yogyakarta', 'D.I. Yogyakarta', 'Daerah Istimewa Yogyakarta']) {
		assert.deepEqual(
			cocokkanWilayah(daftar, nama).map(({ code }) => code),
			['34']
		);
	}
});

test('ringkasan tiap desa sekali saja, dan desa yang gagal dilewati', async () => {
	const kosong = { ...zona(), desa: '' };
	const daftar = await hujanZona([zona(), kosong, zona('BINONG'), zona('Kihiyang')], kini);
	assert.deepEqual(
		daftar.map(({ desa, hari }) => [desa.toLowerCase(), hari.length]),
		[['binong', 3]]
	);
	assert.equal(panggilan.filter((alamat) => alamat.startsWith('https:')).length, 1);
});
