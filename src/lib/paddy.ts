import { expectedPhase, STALE_DAYS } from './condition.ts';
import { daysBetween } from './date.ts';
import {
	iso,
	mix,
	normalsOf,
	round,
	scatter,
	type Flat,
	type Ring,
	type Shape,
	type Spot
} from './iso.ts';
import type { Condition, Period, Phase, Symptom, Zone } from './types.ts';

/** Keadaan padi yang digambar. `lahan`: belum ditanam. `panen`: tinggal tunggul jerami. */
export interface Growth {
	stage: 'lahan' | Phase | 'panen';
	/** Hari setelah tanam; 0 atau kurang berarti belum ditanam. */
	days: number;
	/** Tinggi tanaman terhadap padi dewasa, 0–1. */
	height: number;
	/** Seberapa kuning, 0–1. */
	gold: number;
}

/** Keadaan satu petak yang digambar, sama untuk semua gambar. */
export interface PlotLook {
	growth: Growth;
	/** Warna daun yang tercatat, #RRGGBB. `null`: belum pernah diukur, jadi digambar pucat. */
	leaf: string | null;
	/** Warna daun bawah menurut gejala yang dicatat; kosong berarti sama dengan daun lain. */
	oldLeaf?: string;
	/** Keasaman tanah di luar rentang. */
	problem: boolean;
}

/** Umur saat padi mencapai tinggi penuhnya di gambar. */
const FULL_HEIGHT_DAYS = 60;
const PHASE_ORDER: Phase[] = ['vegetatif', 'generatif', 'pemasakan'];

/**
 * Tinggi mengikuti umur tanaman. Fasenya dari catatan petani; catatan yang sudah lama hanya dipakai
 * bila perkiraan dari tanggal panen belum lebih maju.
 */
export function growthOf(
	zone: Pick<Zone, 'harvest_date'>,
	period: Pick<Period, 'start_date' | 'end_date'>,
	latest: Pick<Condition, 'phase' | 'input_date'> | undefined,
	today: string
): Growth {
	const days = daysBetween(period.start_date, zone.harvest_date ?? today);
	if (zone.harvest_date) return { stage: 'panen', days, height: 0, gold: 1 };
	if (days < 0) return { stage: 'lahan', days, height: 0, gold: 0 };
	const expected = expectedPhase(today, period.end_date);
	const recent = latest && daysBetween(latest.input_date, today) < STALE_DAYS;
	const stage =
		latest && (recent || PHASE_ORDER.indexOf(latest.phase) > PHASE_ORDER.indexOf(expected))
			? latest.phase
			: expected;
	const left = daysBetween(today, period.end_date);
	return {
		stage,
		days,
		height: stage === 'vegetatif' ? 0.24 + 0.76 * Math.min(1, days / FULL_HEIGHT_DAYS) : 1,
		gold: stage === 'pemasakan' ? Math.min(1, Math.max(0.45, 1 - left / 40)) : 0
	};
}

/** Warna daun bila petani belum pernah mencatatnya. Sengaja pucat supaya tidak tampak sehat. */
const UNKNOWN_LEAF = '#a6aba3';

/** Daun tua di bagian bawah yang berubah warna, menurut gejala yang dicatat. */
export const SYMPTOM_COLORS: Partial<Record<Symptom, string>> = {
	daun_tua_menguning: '#e3bf3a',
	bercak_coklat: '#9a6b38',
	daun_jingga_kemerahan: '#d9793a',
	ujung_daun_kering: '#cdb07a'
};

type Point = Flat;
const trail = (points: Point[]): string =>
	points
		.map(([x, y], i) => {
			const [fromX, fromY] = i ? points[i - 1] : [0, 0];
			return `${i ? 'l' : 'm'}${round(x - fromX)} ${round(y - fromY)}`;
		})
		.join('') + 'z';

/** Rumpun kecil untuk hamparan: helai ramping yang ujungnya membuka keluar dari satu pangkal. */
function smallTuft(height: number, width: number, seed: number) {
	const vary = (i: number) => 0.9 + 0.2 * scatter(seed * 10 + i);
	const fan = (tips: Point[], notch: number): string => {
		const points: Point[] = [[-0.14 * width, 0]];
		tips.forEach(([x, y], i) => {
			points.push([x, y]);
			const next = tips[i + 1];
			if (next) points.push([(x + next[0]) * 0.22, -height * notch]);
		});
		return trail([...points, [0.14 * width, 0]]);
	};
	return {
		old: '',
		full: fan(
			[
				[-width, -height * 0.5 * vary(1)],
				[-width * 0.62, -height * 0.8 * vary(2)],
				[-width * 0.2, -height * 0.97 * vary(3)],
				[width * 0.24, -height * vary(4)],
				[width * 0.64, -height * 0.78 * vary(5)],
				[width, -height * 0.48 * vary(6)]
			],
			0.24
		),
		lit: fan(
			[
				[-width * 0.88, -height * 0.6 * vary(7)],
				[-width * 0.42, -height * 0.92 * vary(8)],
				[width * 0.06, -height * 0.98 * vary(9)],
				[width * 0.46, -height * 0.66 * vary(10)]
			],
			0.2
		)
	};
}

/** Rumpun besar untuk gambar satu petak: helai melengkung yang ujungnya merunduk. */
function largeTuft(height: number, width: number, seed: number) {
	const blade = (reach: number, rise: number, from: number, thick: number): string => {
		const tip: Point = [reach * width, -height * rise];
		const bend: Point = [from + (tip[0] - from) * 0.3, -height * Math.min(1.12, rise * 1.12)];
		const p = ([x, y]: Point) => `${round(x)} ${round(y)}`;
		return `m${round(from)} 0q${p([bend[0] - from, bend[1]])} ${p([tip[0] - from, tip[1]])}q${p([
			bend[0] + thick - tip[0],
			bend[1] + thick * 0.4 - tip[1]
		])} ${p([from + thick - tip[0], -tip[1]])}zm${round(-from)} 0`;
	};
	const jig = (i: number, by: number) => (scatter(seed * 17 + i) - 0.5) * by;
	const thick = width * 0.115;
	// [jangkauan ke samping, tinggi ujung, letak pangkal]
	const dark = [
		[1.05, 0.44, 0.1],
		[0.86, 0.72, 0.08],
		[-1.02, 0.42, -0.2],
		[0.5, 0.93, 0.05],
		[-0.7, 0.7, -0.16],
		[-0.12, 0.86, -0.06]
	];
	const light = [
		[-0.86, 0.58, -0.2],
		[-0.42, 0.9, -0.13],
		[0.04, 1.03, -0.05],
		[0.34, 0.8, 0.02],
		[0.7, 0.56, 0.05]
	];
	const draw = (list: number[][], offset: number) =>
		list
			.map(([reach, rise, from], i) =>
				blade(reach + jig(i + offset, 0.22), rise + jig(i + offset + 9, 0.14), from * width, thick)
			)
			.join('');
	// Hanya dipakai bila ada gejala: helai terbawah yang rebah di kedua sisi.
	const old = [
		[1.12, 0.26, 0.12],
		[-1.1, 0.24, -0.22],
		[0.74, 0.36, 0.1]
	];
	return { full: draw(dark, 0), lit: draw(light, 5), old: draw(old, 20) };
}

/** Malai: bulir di sepanjang lengkungan dari dalam rumpun. Makin masak makin merunduk. */
function heads(height: number, width: number, gold: number, count: number): string {
	return Array.from({ length: count }, (_, i) => {
		const side = i % 2 ? 1 : -1;
		const x = side * width * (0.05 + 0.11 * i);
		const from = -height * 0.74;
		const reach = side * width * (0.2 + 0.62 * gold) * (1 - 0.12 * i);
		const top = -height * (1.14 - 0.05 * i) - from;
		const end = -height * (1.08 - 0.42 * gold - 0.05 * i) - from;
		return `m${round(x)} ${round(from)}q${round(reach * 0.35)} ${round(top)} ${round(reach)} ${round(end)}m${round(-x - reach)} ${round(-from - end)}`;
	}).join('');
}

/** Titik tanam dalam baris lurus sejajar sisi terpanjang petak, dari baris terjauh. */
export function plantRows(ring: Ring, rowGap: number, gap: number): Spot[][] {
	const lengths = ring.map(([x, y], i) => {
		const [nextX, nextY] = ring[(i + 1) % ring.length];
		return Math.hypot(nextX - x, nextY - y);
	});
	const [nx, ny] = normalsOf(ring)[lengths.indexOf(Math.max(...lengths))];
	const sign = nx + ny >= 0 ? 1 : -1;
	const [vx, vy] = [nx * sign, ny * sign];
	const [ux, uy] = [vy, -vx];
	const turned = ring.map(([x, y]): Spot => [x * ux + y * uy, x * vx + y * vy]);
	const levels = turned.map(([, v]) => v);
	const low = Math.min(...levels);
	const span = Math.max(...levels) - low;
	const count = Math.max(1, Math.round(span / rowGap));
	const rows: Spot[][] = [];
	for (let row = 0; row < count; row++) {
		const v = low + ((row + 0.5) * span) / count;
		const crossings = turned
			.flatMap(([ax, ay], i) => {
				const [bx, by] = turned[(i + 1) % turned.length];
				return ay > v !== by > v ? [ax + ((bx - ax) * (v - ay)) / (by - ay)] : [];
			})
			.sort((a, b) => a - b);
		const spots: Spot[] = [];
		for (let i = 0; i + 1 < crossings.length; i += 2) {
			const width = crossings[i + 1] - crossings[i];
			const plants = Math.max(1, Math.round(width / gap));
			for (let n = 0; n < plants; n++) {
				const u = crossings[i] + ((n + 0.5) * width) / plants;
				spots.push([u * ux + v * vx, u * uy + v * vy]);
			}
		}
		if (spots.length > 0) rows.push(spots);
	}
	return rows;
}

const start = (spot: Spot, z: number): string => {
	const [x, y] = iso(spot, z);
	return `M${round(x)} ${round(y)}`;
};

/** Padi (atau tunggulnya) di titik tanam, dari baris terjauh. */
export function drawPaddy(
	rows: Spot[][],
	z: number,
	size: { height: number; width: number; large?: boolean },
	{ growth, leaf: known, oldLeaf }: Pick<PlotLook, 'growth' | 'leaf' | 'oldLeaf'>
): Shape[] {
	const leaf = known ?? UNKNOWN_LEAF;
	if (growth.stage === 'lahan') return [];
	if (growth.stage === 'panen') {
		const cut = size.height * 0.16;
		const stalks = [-0.34, -0.1, 0.12, 0.36]
			.map((x, i) => {
				const lean = round((x + 0.05) * size.width * 0.5);
				const up = round(cut * (i % 2 ? 1.15 : 0.85));
				const from = round(x * size.width);
				return `m${from} 0l${lean} ${-up}m${round(-from - lean)} ${up}`;
			})
			.join('');
		return rows.map((row) => ({
			d: row.map((spot) => start(spot, z) + stalks).join(''),
			stroke: '#a77f3f',
			width: size.large ? 1.7 : 0.9
		}));
	}
	const height = size.height * growth.height;
	const width = size.width * (0.55 + 0.45 * growth.height);
	const tufts = [1, 2, 3].map((seed) => (size.large ? largeTuft : smallTuft)(height, width, seed));
	const base = mix(leaf, '#d8a62c', growth.gold * 0.85);
	const dark = mix(base, growth.gold > 0 ? '#6b4a12' : known ? '#1b4a2c' : '#4c5650', 0.4);
	const light = mix(base, known ? '#eef29a' : '#e9ebe4', 0.36);
	const ears =
		growth.stage === 'vegetatif' ? '' : heads(height, width, growth.gold, size.large ? 4 : 2);
	return rows.flatMap((row, r) => {
		const pick = (i: number) => tufts[Math.floor(scatter(r * 31 + i) * 3)];
		const join = (part: (i: number) => string) =>
			row.map((spot, i) => start(spot, z) + part(i)).join('');
		const shapes: Shape[] = [
			{ d: join((i) => pick(i).full), fill: dark },
			{ d: join((i) => pick(i).lit), fill: light }
		];
		if (oldLeaf && size.large) shapes.push({ d: join((i) => pick(i).old), fill: oldLeaf });
		if (ears) {
			shapes.push({
				d: join(() => ears),
				stroke: growth.gold > 0 ? mix('#e9c04a', '#d99a1c', growth.gold) : '#dfe3a0',
				width: size.large ? 2.7 : 1.5,
				class: size.large ? 'grain' : 'grain-small'
			});
		}
		return shapes;
	});
}
