import { UNMEASURED } from './condition.ts';
import type { Tone } from './looks.ts';
import type { Lamp } from './tools.ts';
import type { DeviceNode, Soil } from './types.ts';

/** Isi jawaban `LORATANI_DEVICE_URL`. Waktunya detik Unix; angkanya `null` bila sensor tidak terbaca. */
export interface DeviceState {
	simulasi: boolean;
	nodes: ({ id: number; ts: number | null; masalah: string[]; diam: boolean } & Record<
		SensorKey,
		number | null
	>)[];
	master: { masalah: string[]; ts: number | null };
}
type SensorKey = 'ph' | 'lembap' | 'suhu' | 'n' | 'p' | 'k';

/** Penjelasan tiap kode masalah, dari `masalah.json` milik loratani-iot. */
export type Guides = Record<
	string,
	{ tingkat: ProblemLevel; judul: string; petani: string[]; teknisi: string[]; ganti: string[] }
>;

type ProblemLevel = 'kritis' | 'peringatan' | 'info';

export interface DeviceProblem {
	code: string;
	title: string;
	level: ProblemLevel;
	/** Yang bisa dikerjakan petani sendiri. */
	steps: string[];
	technician: string[];
	parts: string[];
}

export interface Device {
	id: string;
	name: string;
	description: string | null;
	/** Layanan keadaan alat tidak bisa dibaca, jadi alatnya belum tentu bermasalah. */
	unknown: boolean;
	/** Angkanya buatan simulator, bukan dari tanah sungguhan. */
	simulated: boolean;
	soil: Soil | null;
	/** Kapan terakhir mengirim, dalam milidetik. */
	at: number | null;
	silent: boolean;
	battery: 'cukup' | 'lemah' | 'habis';
	signal: 'bagus' | 'lemah';
	/** Dari yang paling mendesak. */
	problems: DeviceProblem[];
	/** Angkanya baru dan sensornya sehat, jadi boleh dicatat. */
	usable: boolean;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SILENT_MS = HOUR;
/** Alat yang baterainya lemah berhemat dan hanya mengirim sejam sekali. */
const SAVING_SILENT_MS = 3 * HOUR;
/** Kotak penerima mengabari tiap menit; selama ini tanpa kabar berarti listrik atau internetnya mati. */
const MASTER_SILENT_MS = 5 * MINUTE;

const LEVELS: ProblemLevel[] = ['kritis', 'peringatan', 'info'];

/** Nama dari backend memakai istilah teknis. Contoh: "Node 1" menjadi "Alat 1". */
export const deviceName = (name: string) => name.replace(/^node\b/i, 'Alat');

const measured = (value: number | null) => (Number.isFinite(value) ? value! : UNMEASURED);

function problemOf(code: string, guides: Guides): DeviceProblem {
	const guide = guides[code];
	return guide
		? {
				code,
				title: guide.judul,
				level: guide.tingkat,
				steps: guide.petani,
				technician: guide.teknisi,
				parts: guide.ganti
			}
		: {
				code,
				title: 'Alat perlu diperiksa',
				level: 'peringatan',
				steps: [`Hubungi teknisi dan sebutkan kode ${code}.`],
				technician: [],
				parts: []
			};
}

/** Menyatukan alat yang terdaftar di backend dengan keadaan terakhirnya. */
export function deviceOf(
	node: DeviceNode,
	state: DeviceState | null,
	guides: Guides,
	now: number
): Device {
	const raw = state?.nodes.find(({ id }) => id === node.simulator_id);
	const base = {
		id: node.id,
		name: deviceName(node.name),
		description: node.description,
		simulated: state?.simulasi === true
	};
	if (!state || !raw) {
		return {
			...base,
			unknown: true,
			soil: null,
			at: null,
			silent: false,
			battery: 'cukup',
			signal: 'bagus',
			problems: [],
			usable: false
		};
	}

	const at = raw.ts ? raw.ts * 1000 : null;
	const limit = raw.masalah.includes('BATERAI_LEMAH') ? SAVING_SILENT_MS : SILENT_MS;
	const silent = raw.diam || raw.masalah.includes('NODE_DIAM') || !at || now - at > limit;
	const lost = state.master.ts && now - state.master.ts * 1000 > MASTER_SILENT_MS;
	const codes = new Set([
		...(lost ? ['MASTER_DIAM'] : []),
		...state.master.masalah,
		...(silent ? ['NODE_DIAM'] : []),
		...raw.masalah
	]);
	const soil =
		raw.ph !== null && Number.isFinite(raw.ph)
			? {
					ph: raw.ph,
					humidity: measured(raw.lembap),
					temperature: measured(raw.suhu),
					nitrogen: measured(raw.n),
					fosfor: measured(raw.p),
					kalium: measured(raw.k)
				}
			: null;
	return {
		...base,
		unknown: false,
		soil,
		at,
		silent,
		battery: codes.has('BATERAI_KRITIS') ? 'habis' : codes.has('BATERAI_LEMAH') ? 'lemah' : 'cukup',
		signal: codes.has('SINYAL_LEMAH') ? 'lemah' : 'bagus',
		problems: [...codes]
			.map((code) => problemOf(code, guides))
			.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)),
		usable: soil !== null && !silent && ![...codes].some((code) => code.startsWith('SENSOR_'))
	};
}

/** Masalah yang perlu dikerjakan; kabar biasa seperti "baru menyala" tidak dihitung. */
export const urgentProblem = ({ problems }: Device): DeviceProblem | undefined =>
	problems.find(({ level }) => level !== 'info');

/** Lampu tiang di gambar; kosong bila petaknya tidak punya alat. */
export const lampOf = (devices: Device[] | null): Lamp | undefined =>
	!devices?.length
		? undefined
		: devices.some(urgentProblem)
			? 'masalah'
			: devices.every(({ unknown }) => unknown)
				? 'padam'
				: 'baik';

/** Keadaan semua alat dalam satu kalimat. `null`: daftar alat sebuah petak tidak bisa dibaca. */
export function devicesSummary(lists: (Device[] | null)[]): { tone: Tone; text: string } {
	const devices = lists.flatMap((list) => list ?? []);
	const broken = devices.filter(urgentProblem);
	if (broken.length === 1) {
		const [{ name }] = broken;
		return { tone: 'warn', text: `${name}: ${urgentProblem(broken[0])!.title.toLowerCase()}` };
	}
	if (broken.length > 1) return { tone: 'warn', text: `${broken.length} alat perlu diperiksa` };
	if (lists.includes(null) || devices.some(({ unknown }) => unknown)) {
		return { tone: 'none', text: 'Keadaan alat belum bisa dibaca' };
	}
	if (devices.length === 0) return { tone: 'none', text: 'Belum ada alat yang terpasang' };
	const who = devices.length === 1 ? devices[0].name : 'Semua alat';
	return { tone: 'good', text: `${who} mengirim angka` };
}

/** Contoh: "5 menit lalu". */
export function sinceLabel(at: number, now: number): string {
	const minutes = Math.floor((now - at) / MINUTE);
	if (minutes < 2) return 'baru saja';
	if (minutes < 60) return `${minutes} menit lalu`;
	const hours = Math.floor(minutes / 60);
	return hours < 24 ? `${hours} jam lalu` : `${Math.floor(hours / 24)} hari lalu`;
}

/** Angka alat sebagai isian formulir. */
export const typedSoil = (soil: Soil) =>
	Object.fromEntries(
		Object.entries(soil).map(([key, value]: [string, number]) => [
			key,
			value === UNMEASURED && key !== 'ph' ? '' : String(value).replace('.', ',')
		])
	) as Record<keyof Soil, string>;
