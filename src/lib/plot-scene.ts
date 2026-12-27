import {
	boundsOf,
	depthOf,
	facesViewer,
	inset,
	iso,
	mix,
	normalsOf,
	onFloor,
	pathOf,
	round,
	scatter,
	shadeOf,
	signedArea,
	type Flat,
	type Ring,
	type Shape,
	type Spot
} from './iso.ts';
import { drawPaddy, plantRows, type PlotLook } from './paddy.ts';
import { surfaceOf, SURFACE } from './field-scene.ts';
import { drawMast, type Lamp } from './tools.ts';

export const SCENE_WIDTH = 360;
/** Ukuran permukaan petak di layar. Sisanya untuk alat ukur di kiri dan benda kerja di kanan. */
const SPAN = { width: 296, height: 150 };
/** Ruang papan keadaan di atas padi. */
const SIGN = 58;
/** Kedalaman tiap lapisan tanah di penampang. */
const WATER = 5;
const MUD = 25;
const BASE = 47;
const BUND = 7;

/**
 * Satu petak dipotong seperti kue: padi, air, lumpur berakar, dan tanah bawah. Dengan `lamp`, tiang
 * alatnya berdiri di tepi depan dan jarum sensornya terlihat menancap di lumpur.
 */
export function plotScene(shape: Ring, look: PlotLook, lamp?: Lamp) {
	const seen = boundsOf(shape.map((spot) => iso(spot)));
	const scale = Math.min(SPAN.width / seen.w, SPAN.height / seen.d);
	const ring = shape.map(([x, y]): Spot => [x * scale, y * scale]);
	const { growth } = look;
	const pale = look.leaf === null && growth.stage !== 'panen';
	const normals = normalsOf(ring);
	const isFront = normals.map(facesViewer);
	const next = (i: number) => (i + 1) % ring.length;
	const surface = surfaceOf(growth, !pale);
	const wet = surface === SURFACE.water || surface === SURFACE.unknown;
	const tone = (lit: string, dim: string, shade: number) => (shade >= 2 ? lit : dim);
	const grey = (color: string) => (pale ? mix(color, '#b9beb6', 0.74) : color);

	// Hanya sisi jauh yang berpematang; sisi dekat dipotong supaya isi tanahnya terlihat.
	const bed = inset(
		ring,
		isFront.map((front) => (front ? 0 : 13))
	);

	const ground: Shape[] = [
		{
			d: pathOf(ring.map((spot) => iso(spot, -BASE - 7))),
			fill: '#17402a',
			opacity: 0.16
		},
		{ d: onFloor(ring), fill: surface }
	];
	const faces: Shape[] = [];
	const roots: string[] = [];
	const pebbles: string[] = [];
	ring.forEach((a, i) => {
		if (!isFront[i]) return;
		const b = ring[next(i)];
		const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const shade = shadeOf(normals[i]);
		const at = (t: number, z: number): Flat =>
			iso([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z);
		const steps = Math.max(2, Math.round(length / 22));
		const wave = Array.from({ length: steps + 1 }, (_, n) => {
			const t = n / steps;
			return at(t, -MUD - 3.5 * Math.sin(t * Math.PI) * Math.sin(t * 9 + i));
		});
		const upper = wet ? -WATER : -3;
		faces.push(
			{
				d: pathOf([at(0, 0), at(1, 0), at(1, -BASE), at(0, -BASE)]),
				fill: grey(tone('#c08d59', '#9a6b40', shade))
			},
			{
				d: pathOf([at(0, 0), at(1, 0), ...wave.toReversed()]),
				fill: grey(tone('#75502f', '#5a3b22', shade))
			},
			{
				d: pathOf([at(0, 0), at(1, 0), at(1, upper), at(0, upper)]),
				fill: wet
					? grey(tone('#6db4c2', '#4a94a5', shade))
					: grey(tone('#c89f66', '#a27c49', shade))
			}
		);
		const count = Math.max(1, Math.round(length / 24));
		for (let n = 0; n < count; n++) {
			const [x, y] = at((n + 0.5) / count, upper);
			const reach = 9 + 6 * scatter(n + i * 9);
			roots.push(
				[-4, -1.2, 1.6, 4.4]
					.map(
						(dx, r) =>
							`M${round(x)} ${round(y)}q${round(dx * 0.3)} ${round(reach * 0.5)} ${dx} ${round(reach * (r % 2 ? 1 : 0.72))}`
					)
					.join('')
			);
		}
		for (let n = 0; n < length / 20; n++) {
			const [x, y] = at(0.04 + 0.92 * scatter(n + i * 13), -MUD - 8 - 12 * scatter(n + i * 7 + 50));
			pebbles.push(`M${round(x)} ${round(y)}h${round(1 + 3 * scatter(n + 70))}`);
		}
	});
	faces.push(
		{ d: pebbles.join(''), stroke: grey('#e6c497'), width: 3, opacity: 0.75 },
		...(growth.stage === 'lahan'
			? []
			: [{ d: roots.join(''), stroke: grey('#ecd9b4'), width: 1, opacity: 0.85 }])
	);

	const bund: Shape[] = [];
	const backs = ring
		.map((_, i) => i)
		.filter((i) => !isFront[i])
		.sort((i, j) => depthOf(ring[i]) - depthOf(ring[j]));
	for (const i of backs) {
		const [a, b, c, e] = [ring[i], ring[next(i)], bed[next(i)], bed[i]];
		bund.push({
			d: pathOf([iso(e, BUND), iso(c, BUND), iso(c), iso(e)]),
			fill: grey(tone('#8a623b', '#6f4c2b', shadeOf([-normals[i][0], -normals[i][1]])))
		});
		bund.push({
			d: pathOf([iso(a, BUND), iso(b, BUND), iso(c, BUND), iso(e, BUND)]),
			fill: grey('#9dbb58')
		});
	}
	const middle = (i: number): Spot => [(ring[i][0] + bed[i][0]) / 2, (ring[i][1] + bed[i][1]) / 2];
	bund.push({
		d: backs.map((i) => pathOf([iso(middle(i), BUND), iso(middle(next(i)), BUND)], false)).join(''),
		stroke: grey('#dcbd85'),
		width: 4.2
	});
	// Penampang pematang di kedua ujungnya.
	for (const i of backs) {
		for (const [corner, neighbour] of [
			[i, (i + ring.length - 1) % ring.length],
			[next(i), next(i)]
		]) {
			if (!isFront[neighbour]) continue;
			const [outer, inner] = [ring[corner], bed[corner]];
			bund.push({
				d: pathOf([iso(outer, BUND), iso(inner, BUND), iso(inner), iso(outer)]),
				fill: grey(tone('#8a623b', '#6a4729', shadeOf(normals[neighbour])))
			});
		}
	}

	const k = Math.max(0.8, Math.sqrt(signedArea(bed) / 72 / 600));
	const planted = inset(
		bed,
		isFront.map((front) => (front ? 7 : 9))
	);
	const rows = plantRows(planted, 27 * k, 21 * k);
	const ends = (row: Spot[]) => [iso(row[0]), iso(row.at(-1)!)];
	const sheen: Shape[] = [];
	if (wet) {
		if (growth.stage !== 'lahan') {
			sheen.push({
				d: rows.map((row) => pathOf(ends(row), false)).join(''),
				stroke: mix(surface, '#24564a', 0.6),
				width: 8 * k,
				opacity: 0.4
			});
		}
		sheen.push({
			d: rows
				.slice(1)
				.map((row, i) => {
					const [[ax, ay], [bx, by]] = ends(row);
					const from = 0.08 + 0.55 * scatter(i * 3 + 2);
					const point = (t: number): Flat => [ax + (bx - ax) * t, ay + (by - ay) * t - 8 * k];
					return (
						pathOf([point(from), point(from + 0.18)], false) +
						pathOf([point(from + 0.22), point(from + 0.26)], false)
					);
				})
				.join(''),
			stroke: '#f1fbfb',
			width: 1.8,
			opacity: 0.9
		});
	} else {
		// Tanah yang mengering retak-retak.
		sheen.push({
			d: rows
				.flatMap((row, r) =>
					row
						.filter((_, i) => scatter(r * 11 + i) > 0.45)
						.map((spot, i) => {
							const [x, y] = iso([spot[0] + 9 * k, spot[1] + 10 * k]);
							const turn = scatter(r * 7 + i) > 0.5 ? 1 : -1;
							return `M${round(x)} ${round(y)}l${5 * turn} 2.2l${4 * turn}-1.4m${-4 * turn} 1.4l${1.5 * turn} 3.4`;
						})
				)
				.join(''),
			stroke: mix(surface, '#4b3018', 0.45),
			width: 1.1
		});
	}
	const plants = drawPaddy(rows, 0, { height: 62 * k, width: 17 * k, large: true }, look);
	const straw = growth.stage === 'panen' ? strawAt(rows, k) : [];

	const mast: Shape[] = [];
	if (lamp) {
		const reach = (i: number) =>
			isFront[i]
				? Math.hypot(ring[next(i)][0] - ring[i][0], ring[next(i)][1] - ring[i][1]) *
					(1 + shadeOf(normals[i]) * 0.2)
				: 0;
		const side = ring.reduce((best, _, i) => (reach(i) > reach(best) ? i : best), 0);
		const [a, b, [nx, ny]] = [ring[side], ring[next(side)], normals[side]];
		const length = Math.max(60, Math.hypot(b[0] - a[0], b[1] - a[1]));
		/** Titik di sisi potongan, `along` satuan dari tengahnya; sisi yang pendek merapatkannya. */
		const onCut = (along: number, z: number): Flat => {
			const t = 0.5 + along / length;
			return iso([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z);
		};
		const spot: Spot = [(a[0] + b[0]) / 2 - nx * 11, (a[1] + b[1]) / 2 - ny * 11];
		const needles = [-6, -3, 0, 3, 6];
		mast.push(
			...drawMast(spot, 1, lamp),
			{
				d: pathOf([iso(spot, 6), onCut(-13, 3), onCut(-17, -1)], false),
				stroke: '#23473b',
				width: 1.6
			},
			{
				d: needles
					.map((along) => pathOf([onCut(along - 17, -9), onCut(along - 17, -27)], false))
					.join(''),
				stroke: '#eef2f0',
				width: 1.7
			},
			{
				d: pathOf([onCut(-26, 0), onCut(-8, 0), onCut(-8, -10), onCut(-26, -10)]),
				fill: '#23473b',
				stroke: '#23473b',
				width: 1.5
			}
		);
	}

	const from = (seen.left + seen.w / 2) * scale - SCENE_WIDTH / 2;
	const top = Math.min(
		...rows.flat().map((spot) => iso(spot)[1] - (growth.height * 66 + 8) * k),
		...ring.map((spot) => iso(spot, BUND)[1])
	);
	const ceiling = top - SIGN;
	const bottom = Math.max(...ring.map((spot) => iso(spot, -BASE - 7)[1])) + 8;
	const left = ring.reduce((a, b, i) => (iso(b)[0] < iso(ring[a])[0] ? i : a), 0);
	const foot = iso(middle(left), BUND);
	return {
		/** Geseran supaya gambar mulai dari (0, 0). */
		shift: [round(-from), round(-ceiling)] as Flat,
		height: Math.ceil(bottom - ceiling),
		shapes: [...ground, ...sheen, ...bund, ...faces, ...plants, ...straw, ...mast],
		/** Pangkal patok papan keadaan, di ujung kiri pematang. */
		pole: [round(foot[0] - from), round(foot[1] - ceiling)] as Flat
	};
}

/** Ikatan jerami di lahan yang sudah dipanen. */
function strawAt(rows: Spot[][], k: number): Shape[] {
	const spots = [
		[0.38, 0.8],
		[0.7, 0.36]
	].map(([down, across]) => {
		const row = rows[Math.floor(rows.length * down)];
		return row[Math.floor(row.length * across)];
	});
	return spots
		.toSorted((a, b) => depthOf(a) - depthOf(b))
		.flatMap((spot): Shape[] => {
			const [x, y] = iso(spot);
			const p = (dx: number, dy: number) => `${round(x + dx * k)} ${round(y + dy * k)}`;
			return [
				{
					d: `M${p(-17, 1)}Q${p(0, 9)} ${p(17, 1)}Q${p(0, -7)} ${p(-17, 1)}z`,
					fill: '#6b4a24',
					opacity: 0.35
				},
				{
					d: `M${p(-14, 0)}Q${p(-5, -16)} ${p(-4, -24)}L${p(-15, -42)}L${p(-8, -39)}L${p(-4, -47)}L${p(1, -40)}L${p(7, -47)}L${p(9, -38)}L${p(16, -41)}L${p(4, -24)}Q${p(5, -16)} ${p(14, 0)}Q${p(0, 7)} ${p(-14, 0)}z`,
					fill: '#d9a441'
				},
				{
					d: `M${p(-10, -1)}Q${p(-3, -16)} ${p(-3, -24)}M${p(-3, 2)}L${p(-1, -24)}M${p(5, 2)}L${p(1.5, -24)}M${p(-1.5, -26)}L${p(-6, -38)}M${p(1, -26)}L${p(2, -38)}M${p(2, -26)}L${p(9, -36)}`,
					stroke: '#a97a28',
					width: 1.2
				},
				{ d: `M${p(-4.5, -24)}Q${p(0, -21.5)} ${p(4.5, -24)}`, stroke: '#7d5320', width: 3.4 * k }
			];
		});
}
