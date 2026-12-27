import { PH_IDEAL } from './condition.ts';
import {
	box,
	circle,
	iso,
	loft,
	onFloor,
	pathOf,
	round,
	scatter,
	soften,
	type Flat,
	type Ring,
	type Shape,
	type Spot
} from './iso.ts';

/** Benda kerja petani di samping petak. Titik (0, 0) ada di tengah alasnya. */
export type Tool = 'dolomit' | 'alat' | 'buku';

/** Skala jarum alat ukur dan mistar pH; di luar ini penunjuknya berhenti di ujung. */
const PH_SCALE = { min: 3.5, max: 9 };
/** Letak sebuah pH di skala itu, 0 sampai 1. */
export const phShare = (ph: number): number =>
	(Math.min(PH_SCALE.max, Math.max(PH_SCALE.min, ph)) - PH_SCALE.min) /
	(PH_SCALE.max - PH_SCALE.min);

/** Persegi panjang di sekitar titik tengahnya. */
const plate = (cx: number, cy: number, w: number, d: number): Ring =>
	box(cx - w / 2, cy - d / 2, w, d);

const slab = (ring: Ring, z: number, height: number, base: string, top?: string) =>
	loft(
		[
			{ ring, z },
			{ ring, z: z + height }
		],
		base,
		top
	);

/** Garis atau bidang pada sisi depan kiri benda, dalam koordinat datar sisi itu. */
const onFront = (points: Flat[], y: number, closed = true) =>
	pathOf(
		points.map(([x, z]) => iso([x, y], z)),
		closed
	);

const shadow = (ring: Ring): Shape => ({ d: onFloor(ring), fill: '#1d3b2a', opacity: 0.14 });

/** Karung dolomit dengan kapur yang sudah dituang sedikit. Namanya ditulis di samping gambar. */
function sack(): Shape[] {
	const at = (w: number, d: number, z: number) => ({ ring: soften(plate(0, 0, w, d), 7), z });
	const front = 11.2;
	const band = (low: number, high: number, y: number): Shape => ({
		d: onFront(
			[
				[-14, low],
				[14, low],
				[14, high],
				[-14, high]
			],
			y
		),
		fill: '#4d6472'
	});
	return [
		shadow(soften(plate(1, 3, 52, 34), 12)),
		...loft(
			[
				at(34, 17, 0),
				at(39, 21, 4),
				at(40, 22.4, 14),
				at(40, 22.4, 27),
				at(37.5, 19, 38),
				at(35, 10, 44),
				at(34, 3.4, 47)
			],
			'#f4efe2'
		),
		// Lipatan mulut karung yang dijahit.
		...slab(soften(plate(0, 0, 34, 3), 1), 47, 7, '#e9e1cd', '#fffdf4'),
		{
			d: onFront(
				[
					[-16, 50.4],
					[16, 50.4]
				],
				1.6,
				false
			),
			stroke: '#b3261e',
			width: 1.1
		},
		// Cap karung bergambar gundukan batu kapur, bukan daun, supaya tidak dikira pupuk.
		band(9, 29, front),
		band(32, 34, front - 0.5),
		{
			d: onFront(
				[
					[-11, 13],
					[-4, 23],
					[-0.5, 18.4],
					[3, 25],
					[11, 13]
				],
				front
			),
			fill: '#fffdf4'
		},
		...loft(
			[
				{ ring: circle(-12, 27, 13, 14), z: 0 },
				{ ring: circle(-12, 27, 10.4, 14), z: 3.4 },
				{ ring: circle(-12.6, 26.6, 5, 14), z: 7.6 },
				{ ring: circle(-13, 26.4, 0.8, 14), z: 9.4 }
			],
			'#fbf8ee',
			'#ffffff'
		)
	];
}

/**
 * Alat ukur tanah genggam yang ditancapkan ke segumpal tanah contoh, bukan ke petaknya, karena
 * datanya diketik petani. Jarumnya hanya ada bila `ph` sudah dicatat.
 */
export function drawMeter(ph?: number): Shape[] {
	const lump = (r: number, z: number) => ({
		ring: circle(0, 0, 1, 12).map(([x, y], i): Spot => {
			const size = r * (0.9 + scatter(i + 3) * 0.2);
			return [x * size, y * size * 0.86];
		}),
		z
	});
	const prong = (x: number) =>
		loft(
			[
				{ ring: circle(x, 0, 1.5, 8), z: 9 },
				{ ring: circle(x, 0, 1.5, 8), z: 31 }
			],
			'#d3d8da'
		);
	const body = (w: number, d: number, z: number) => ({ ring: soften(plate(0, 0, w, d), 4), z });
	const front = 6.7;
	const hub = 45;
	/** Titik di muka alat: `share` 0 paling kiri, 1 paling kanan. */
	const polar = (r: number, share: number): Flat => {
		const angle = Math.PI * (1.04 - 1.08 * share);
		return [r * Math.cos(angle), hub + r * Math.sin(angle)];
	};
	const arc = (r: number, from: number, to: number): Flat[] =>
		Array.from({ length: 9 }, (_, i) => polar(r, from + ((to - from) * i) / 8));
	const [low, high] = [phShare(PH_IDEAL.min), phShare(PH_IDEAL.max)];
	const zone = (from: number, to: number, stroke: string): Shape => ({
		d: onFront(arc(10.4, from, to), front, false),
		stroke,
		width: 4,
		class: 'flat'
	});
	return [
		shadow(circle(1, 2, 25, 18)),
		...loft([lump(20, 0), lump(20.6, 4), lump(16, 8.4), lump(8, 11)], '#7b5637', '#94704b'),
		...prong(-6.5),
		...prong(6.5),
		...loft(
			[body(24, 9, 30), body(30, 13, 34), body(32, 13.2, 48), body(32, 13.2, 62), body(29, 10, 66)],
			'#f2b71c'
		),
		{ d: onFront([...arc(14, 0, 1)], front), fill: ph === undefined ? '#cfd8d3' : '#ffffff' },
		...(ph === undefined
			? []
			: [
					zone(0, low, '#d8483c'),
					zone(low, high, '#2f9a4a'),
					zone(high, 1, '#d8483c'),
					{
						d: onFront([[0, hub], polar(12, phShare(ph))], front, false),
						stroke: '#14241a',
						width: 2
					},
					{ d: onFront(circle(0, hub, 2.2, 8), front), fill: '#14241a' }
				]),
		{
			d: onFront(
				[
					[-9, 35],
					[9, 35],
					[9, 38],
					[-9, 38]
				],
				front
			),
			fill: '#1d3b2a'
		}
	];
}

/** Keadaan lampu di tiang alat: hijau mengirim, merah perlu diperiksa, tanpa warna belum diketahui. */
export type Lamp = 'baik' | 'masalah' | 'padam';
const LAMPS: Record<Lamp, string> = { baik: '#2fae5b', masalah: '#d8322a', padam: '#8b9791' };

/** Tiang alat: pipa, kotak berlampu, antena, dan panel surya yang menghadap utara. */
export function drawMast([x, y]: Spot, k: number, lamp: Lamp): Shape[] {
	const pipe = circle(x, y, 2.1 * k, 8);
	const level = (ring: Ring, z: number) => ({ ring, z: z * k });
	const around = (w: number, d: number) => soften(plate(x, y, w * k, d * k), 2 * k);
	const point = (dx: number, dy: number, z: number) => iso([x + dx * k, y + dy * k], z * k);
	const panel = (drop: number) =>
		pathOf([
			point(-14, -9, 84 - drop),
			point(14, -9, 84 - drop),
			point(14, 9, 88 - drop),
			point(-14, 9, 88 - drop)
		]);
	const bars = [-7, 0, 7]
		.map((dx) => pathOf([point(dx, -9, 84), point(dx, 9, 88)], false))
		.join('');
	// Garis sepanjang nol dengan ujung bulat menjadi titik.
	const [lampX, lampY] = point(0, 6.6, 66).map(round);
	const [tipX, tipY] = point(11, 0, 101).map(round);
	const wave = (r: number) =>
		`M${round(tipX - r * 0.7 * k)} ${round(tipY - r * 0.7 * k)}a${round(r * k)} ${round(r * k)} 0 0 1 ${round(r * 1.4 * k)} 0`;
	return [
		shadow(circle(x + 3 * k, y + 3 * k, 10 * k, 12)),
		...loft([level(pipe, 0), level(pipe, 84)], '#e4eae6'),
		{
			d: pathOf([point(2.6, 1, 56), point(3.4, 2, 30), point(2.6, 1, 0)], false),
			stroke: '#23473b',
			width: 1.1 * k
		},
		{ d: pathOf([point(11, 0, 84), point(11, 0, 101)], false), stroke: '#23473b', width: 1.5 * k },
		{ d: panel(2.4), fill: '#14302a' },
		{ d: panel(0), fill: '#2b5a8c' },
		{ d: bars, stroke: '#a9c9e8', width: 0.8 * k },
		...loft([level(around(17, 12), 54), level(around(17, 12), 75)], '#fbf6ea'),
		...(lamp === 'baik'
			? [{ d: wave(5) + wave(9.5), stroke: '#23473b', width: 1.5 * k, class: 'lamp' }]
			: []),
		{
			d: `M${lampX} ${lampY}h0`,
			stroke: LAMPS[lamp],
			width: 13 * k,
			opacity: 0.35,
			class: lamp === 'padam' ? undefined : 'lamp'
		},
		{ d: `M${lampX} ${lampY}h0`, stroke: LAMPS[lamp], width: 6 * k }
	];
}

/** Buku catatan yang terbuka dengan pensil. */
function book(): Shape[] {
	const page = (cx: number) => slab(plate(cx, 0, 24, 36), 2, 4, '#e6e0d0', '#fffef8');
	const line = (cx: number, y: number, from = -8.5, to = 9) =>
		pathOf([iso([cx + from, y], 6), iso([cx + to, y], 6)], false);
	const rows = [-12, -5, 2, 9];
	const check = (y: number) =>
		pathOf([iso([-22, y - 0.4], 6), iso([-20.4, y + 1.6], 6), iso([-17.4, y - 3], 6)], false);
	const along = (from: number, to: number, half: number): Ring => {
		// Pensil rebah serong di halaman kanan.
		const [ux, uy] = [0.5, 0.866];
		const point = (s: number, side: number): Spot => [13 + ux * s - uy * side, uy * s + ux * side];
		return [point(from, -half), point(to, -half), point(to, half), point(from, half)];
	};
	const tip = along(11, 18, 2);
	const end: Spot = [(tip[1][0] + tip[2][0]) / 2, (tip[1][1] + tip[2][1]) / 2];
	return [
		shadow(soften(plate(1, 3, 60, 48), 6)),
		...slab(soften(plate(0, 0, 53, 41), 2), 0, 2, '#1f6b45'),
		...page(-12.4),
		...page(12.4),
		{ d: rows.map((y) => line(-12.4, y, -3)).join(''), stroke: '#8a9a8f', width: 1.3 },
		{ d: rows.map((y) => line(12.4, y)).join(''), stroke: '#c3ccc3', width: 1.1 },
		{ d: rows.slice(0, 3).map(check).join(''), stroke: '#2e7d4a', width: 1.8 },
		...slab(along(-17, 11, 2), 6, 4, '#f2b71c'),
		...slab(along(-21, -17, 2), 6, 4, '#d9786a'),
		...slab([tip[0], end, end, tip[3]], 6, 3, '#e8c79a')
	];
}

/** Alat ukur sebagai tindakan selalu tanpa jarum: belum ada hasil yang bisa ditunjuk. */
export const drawTool = (tool: Tool): Shape[] =>
	tool === 'dolomit' ? sack() : tool === 'buku' ? book() : drawMeter();
