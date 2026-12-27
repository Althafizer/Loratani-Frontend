import { addDays, todayWib } from '../src/lib/date.ts';
import type { DeviceState } from '../src/lib/device.ts';
import type {
	Condition,
	DeviceNode,
	Period,
	Phase,
	Profile,
	Symptom,
	Zone
} from '../src/lib/types.ts';

/** Kata sandi semua akun contoh. Hanya berlaku di backend tiruan. */
export const PASSWORD = 'demo12345';

export type Account = Profile & { password: string };
export type OwnedPeriod = Period & { user_id: string };

/** ID dibuat tetap agar login dan tanda di browser tetap cocok setelah demo dijalankan ulang. */
const id = (group: number, n: number) =>
	`00000000-0000-4000-8000-${String(group * 1000 + n).padStart(12, '0')}`;

const account = (
	n: number,
	full_name: string,
	email: string,
	rest: Partial<Account> = {}
): Account => ({
	id: id(1, n),
	full_name,
	email,
	password: PASSWORD,
	role: 'user',
	status: 'active',
	gender: 'prefer_not_to_say',
	birthday: '1980-05-17',
	phone_number: null,
	address: null,
	created_at: '2026-01-05T03:00:00.000Z',
	updated_at: '2026-01-05T03:00:00.000Z',
	...rest
});

export const ACCOUNTS: Account[] = [
	account(1, 'Petani Contoh', 'petani@contoh.id'),
	account(2, 'Admin Contoh', 'admin@contoh.id', { role: 'admin' }),
	account(3, 'Moderator Contoh', 'moderator@contoh.id', { role: 'moderator' }),
	account(4, 'Petani Baru', 'petani.baru@contoh.id'),
	account(5, 'Petani Nonaktif', 'petani.nonaktif@contoh.id', { status: 'inactive' })
];

/** Saran contoh yang ditulis tangan, bukan hasil AI. */
export function sampleAdvice(condition: Pick<Condition, 'ph' | 'leaf_condition'>) {
	const items: { title: string; description: string }[] = [];
	if (condition.ph < 5.5) {
		items.push({
			title: 'Tambahkan dolomit secara bertahap (contoh)',
			description: `pH tanah ${String(condition.ph).replace('.', ',')} terlalu asam untuk padi.\nTabur dolomit merata, lalu ukur pH lagi setelah 1–2 minggu.`
		});
	}
	if (condition.leaf_condition.includes('daun_tua_menguning')) {
		items.push({
			title: 'Periksa kebutuhan nitrogen (contoh)',
			description:
				'Daun tua yang menguning bisa menandakan kekurangan nitrogen.\nCocokkan dengan Bagan Warna Daun sebelum memupuk.'
		});
	}
	if (items.length === 0) {
		items.push({
			title: 'Lanjutkan perawatan seperti biasa (contoh)',
			description:
				'Belum ada masalah yang terlihat dari catatan ini.\nUkur lagi beberapa hari ke depan.'
		});
	}
	return items;
}

/** Beberapa wilayah contoh saja, dengan kode resminya agar prakiraan hujan BMKG tetap tampil. */
const REGION_NAMES: Record<string, string> = {
	'32': 'Jawa Barat',
	'3213': 'Kabupaten Subang',
	'321308': 'Binong',
	'3213082001': 'Cicadas',
	'3213082002': 'Kihiyang',
	'3213082003': 'Binong',
	'3213082004': 'Kediri',
	'3213082010': 'Citrajaya',
	'321307': 'Pagaden',
	'3213072011': 'Pagaden',
	'3213072015': 'Gunungsari',
	'3201': 'Kabupaten Bogor',
	'320101': 'Cibinong',
	'3201011001': 'Pondok Rajeg',
	'3201011012': 'Pabuaran',
	'33': 'Jawa Tengah',
	'3321': 'Kabupaten Demak',
	'332111': 'Demak',
	'3321111018': 'Bintoro',
	'3321112012': 'Kalikondang'
};

/** Bentuk datar seperti jawaban `/regional/*`: kode anak diawali kode induknya. */
const LIST_BY_DIGITS: Record<number, string> = {
	2: 'provinces',
	4: 'regencies',
	6: 'districts',
	10: 'villages'
};
export const REGIONS = Object.entries(REGION_NAMES).map(([kode, nama]) => ({
	list: LIST_BY_DIGITS[kode.length],
	kode,
	nama
}));

const SAMPLE_REGION = {
	provinsi: 'Jawa Barat',
	kabupaten: 'Kabupaten Subang',
	kecamatan: 'Binong',
	desa: 'Binong'
};
/** Zona yang dibuat sebelum lokasi diminta. */
const NO_REGION = { provinsi: '', kabupaten: '', kecamatan: '', desa: '' };

const DEVICES: DeviceNode[] = [
	'Dekat pintu air',
	'Di sebelah gubuk',
	'Cadangan, disimpan di rumah',
	'Rusak, menunggu teknisi'
].map((description, i) => ({
	id: id(6, i + 1),
	name: `Node ${i + 1}`,
	description,
	simulator_id: i + 1
}));

/** Tiruan jawaban simulator alat. Angkanya bergerak pelan supaya terlihat hidup. */
export function deviceState(now = Date.now()): DeviceState {
	const ts = Math.floor(now / 30_000) * 30;
	const wave = (i: number, size: number, digits: number) =>
		Number((Math.sin(ts / 240 + i * 2) * size).toFixed(digits));
	const values = [
		{ ph: 4.9, lembap: 62, suhu: 28.4, n: 38, p: 20, k: 92, masalah: [], diam: false },
		{
			ph: 5.8,
			lembap: 57,
			suhu: 28.9,
			n: 41,
			p: 21,
			k: 90,
			masalah: ['BATERAI_LEMAH'],
			diam: false
		},
		{ ph: 6.2, lembap: 64, suhu: 27.8, n: 44, p: 23, k: 98, masalah: [], diam: false },
		{ ph: null, lembap: null, suhu: null, n: null, p: null, k: null, masalah: [], diam: true }
	];
	return {
		simulasi: true,
		nodes: values.map((value, i) => ({
			...value,
			id: i + 1,
			ph: value.ph && Number((value.ph + wave(i, 0.06, 2)).toFixed(2)),
			lembap: value.lembap && Number((value.lembap + wave(i, 1.4, 1)).toFixed(1)),
			suhu: value.suhu && Number((value.suhu + wave(i, 0.4, 1)).toFixed(1)),
			ts: value.diam ? ts - 9 * 3600 : ts
		})),
		master: { masalah: [], ts }
	};
}

const X = 107.7524;
const Y = -6.3554;
const SIZE = 0.0008;

/** Data awal dengan tanggal dihitung dari hari ini, agar demo selalu terlihat baru. */
export function seed() {
	const today = todayWib();
	const day = (offset: number) => addDays(today, offset);
	const farmer = ACCOUNTS[0].id;

	const periods: OwnedPeriod[] = [
		{ name: 'Musim ini', start_date: day(-28), end_date: day(92) },
		{ name: 'Musim lalu', start_date: day(-170), end_date: day(-52) }
	].map((period, i) => ({ id: id(2, i + 1), user_id: farmer, description: null, ...period }));

	const zones: Zone[] = [];
	const conditions: Condition[] = [];

	function zone(name: string, column: number, period: Period, harvest_date: string | null): Zone {
		const x = X + column * 0.001;
		const corners: [number, number][] = [
			[x, Y],
			[x + SIZE, Y],
			[x + SIZE, Y + SIZE],
			[x, Y + SIZE],
			[x, Y]
		];
		const created: Zone = {
			id: id(3, zones.length + 1),
			planting_period_id: period.id,
			name,
			description: null,
			wide_m2: 7831,
			geojson_data: { type: 'Polygon', coordinates: [corners] },
			variety: 'Inpari 32',
			...(name === 'Zona D' ? NO_REGION : SAMPLE_REGION),
			harvest_date
		};
		zones.push(created);
		return created;
	}

	function measure(
		{ id: zone_id, geojson_data }: Zone,
		phase: Phase,
		symptom: Symptom,
		rows: [
			offset: number,
			ph: number,
			humidity: number,
			temperature: number,
			n: number,
			p: number,
			k: number
		][]
	): void {
		const [lng, lat] = geojson_data.coordinates[0][0];
		for (const [offset, ph, humidity, temperature, nitrogen, fosfor, kalium] of rows) {
			const time = `${day(offset)}T01:00:00.000Z`;
			conditions.push({
				id: id(4, conditions.length + 1),
				zone_id,
				input_date: day(offset),
				coordinate: {
					lng: Number((lng + SIZE / 2).toFixed(6)),
					lat: Number((lat + SIZE / 2).toFixed(6))
				},
				ph,
				humidity,
				temperature,
				nitrogen,
				fosfor,
				kalium,
				phase,
				leaf_color: symptom === 'tidak_ada_gejala' ? '#5F8F32' : '#93B43F',
				leaf_condition: [symptom],
				notes: null,
				created_at: time,
				updated_at: time,
				recommendations: []
			});
		}
		// Hanya catatan terbaru tiap zona yang sudah punya saran.
		const last = conditions[conditions.length - 1];
		last.recommendations = sampleAdvice(last).map((item, i) => ({
			id: id(5, conditions.length * 10 + i),
			condition_id: last.id,
			...item,
			created_at: `${last.input_date}T01:01:0${i}.000Z`
		}));
	}

	const [current, previous] = periods;
	measure(zone('Zona A', 0, current, null), 'vegetatif', 'tidak_ada_gejala', [
		[-26, 6.0, 66, 27.5, 45, 22, 98],
		[-20, 6.1, 63, 28, 44, 23, 97],
		[-14, 6.1, 65, 27, 46, 22, 99],
		[-8, 6.2, 65, 27.5, 45, 24, 98],
		[-2, 6.3, 64, 28, 44, 23, 100]
	]);
	measure(zone('Zona B', 1, current, null), 'vegetatif', 'daun_tua_menguning', [
		[-26, 5.6, 66, 27.5, 47, 21, 95],
		[-21, 5.4, 65, 27, 45, 22, 96],
		[-16, 5.3, 64, 28, 43, 21, 94],
		[-11, 5.1, 63, 28.5, 41, 20, 95],
		[-7, 5.0, 62, 28, 39, 21, 93],
		[-1, 4.9, 61.8, 28.5, 38, 20, 92]
	]);
	measure(zone('Zona C', 2, current, null), 'vegetatif', 'tidak_ada_gejala', [
		[-18, 5.9, 68, 27, 42, 20, 90],
		[-9, 5.8, 67, 27.5, 41, 21, 91]
	]);
	zone('Zona D', 3, current, null);
	measure(zone('Zona A', 0, previous, day(-54)), 'pemasakan', 'tidak_ada_gejala', [
		[-88, 5.9, 60, 28, 40, 20, 92],
		[-72, 6.0, 58, 28.5, 38, 21, 90],
		[-60, 6.0, 55, 29, 36, 20, 89]
	]);

	/** Alat yang terpasang: zona B sehat, zona C baterainya lemah. */
	const links = [1, 2].map((i) => ({ zone_id: zones[i].id, device_id: DEVICES[i - 1].id }));
	return {
		users: ACCOUNTS.map((user) => ({ ...user })),
		periods,
		zones,
		conditions,
		devices: DEVICES,
		links
	};
}
