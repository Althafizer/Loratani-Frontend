import { contains, crossesItself } from './geo.ts';
import {
	boundsOf,
	box,
	circle,
	depthOf,
	facesViewer,
	floorAt,
	hull,
	inset,
	iso,
	mix,
	normalsOf,
	onFloor,
	oriented,
	pathOf,
	round,
	scatter,
	shadeOf,
	signedArea,
	soften,
	tones,
	type Flat,
	type Ring,
	type Shape,
	type Spot
} from './iso.ts';
import type { Growth, PlotLook } from './paddy.ts';

/**
 * Satu petak sebagai balok tanah: gambar besar di beranda. Bentuknya mengikuti batas petak, tetapi
 * diluruskan ke sisi terpanjangnya supaya baris padinya rapi.
 */

const BUND = 11.4;
/** Lebar dan tinggi permukaan petak di gambar. */
const SPAN = { width: 240, height: 122 };

function distanceToEdge([x, y]: Spot, ring: Ring): number {
	return Math.min(
		...ring.map(([ax, ay], i) => {
			const [bx, by] = ring[(i + 1) % ring.length];
			const [dx, dy] = [bx - ax, by - ay];
			const share = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
			const at = Math.max(0, Math.min(1, share));
			return Math.hypot(x - ax - dx * at, y - ay - dy * at);
		})
	);
}

/** Bayangan di tanah: garis tepi yang dimekarkan dari titik tengahnya. */
function grow(ring: Ring, by: number): Ring {
	const { left, top, w, d } = boundsOf(ring);
	const [cx, cy] = [left + w / 2, top + d / 2];
	return ring.map(([x, y]) => [
		cx + (x - cx) * (1 + (by * 2) / w),
		cy + (y - cy) * (1 + (by * 2) / d)
	]);
}

/**
 * Garis luar dan garis dalam pematang, memenuhi gambar dan berpusat di (0, 0). Bentuk yang tidak
 * bisa diberi pematang diganti garis luarnya, dan terakhir diganti persegi panjang.
 */
export function blockRings(shape: Ring): { outer: Ring; inner: Ring } {
	const fit = (ring: Ring): Ring => {
		const { left, top, w, d } = boundsOf(ring.map((spot) => iso(spot)));
		const scale = Math.min(SPAN.width / w, SPAN.height / d);
		// Titik tengah di layar dikembalikan ke denah, supaya petak selalu berada di tengah gambar.
		const [cx, cy] = floorAt([left + w / 2, top + d / 2]);
		return ring.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]);
	};
	const framed = (outer: Ring) => {
		const inner = inset(outer, BUND);
		const fits =
			signedArea(inner) > signedArea(outer) * 0.4 &&
			!crossesItself(inner) &&
			inner.every((spot) => contains(outer, spot)) &&
			hillsAt(inner).length >= 12;
		return fits ? { outer, inner } : undefined;
	};

	// Sisi yang membuat kotak pembungkusnya paling kecil dijadikan sumbu.
	const turned = hull(shape)
		.map((a, i, around) => {
			const b = around[(i + 1) % around.length];
			const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
			const turn = (extra: number) =>
				shape.map(([x, y]): Spot => {
					const [c, s] = [Math.cos(angle + extra), Math.sin(angle + extra)];
					return [x * c - y * s, x * s + y * c];
				});
			const flat = turn(0);
			const { w, d } = boundsOf(flat);
			return { size: w * d, ring: d >= w ? flat : turn(Math.PI / 2) };
		})
		.reduce((best, item) => (item.size < best.size * 0.999 ? item : best)).ring;
	const { w, d } = boundsOf(turned);
	return (
		framed(fit(turned)) ??
		framed(fit(oriented(hull(turned)))) ??
		framed(fit(box(0, 0, 1, Math.max(1.3, d / w))))!
	);
}

// ---------------------------------------------------------------------------------------------
// Padi

/** Jarak rumpun dalam baris, jarak dua baris berpasangan, dan lorong di antara pasangan. */
const HILL = 15.8;
const PAIR = 16.4;
const LANE = 26.6;
/** Tebal irisan kedalaman; rumpun di irisan yang sama digambar dalam satu path. */
const BAND = 16.4;

/** Letak rumpun: berbaris dua-dua dengan lorong air (jajar legowo), menjauh dari pematang. */
function hillsAt(inner: Ring): { spot: Spot; row: number }[] {
	const { left, top, w, d } = boundsOf(inner);
	const lines = [0];
	while (lines.at(-1)! < w) lines.push(lines.at(-1)! + (lines.length % 2 ? PAIR : LANE));
	while (lines.at(-1)! > w - 17.7) lines.pop();
	const hills = Math.floor((d - 17.7) / HILL);
	if (lines.length === 0) return [];
	const [x0, y0] = [left + (w - lines.at(-1)!) / 2, top + (d - hills * HILL) / 2];
	return lines
		.flatMap((line, i) =>
			Array.from({ length: Math.max(0, hills + 1) }, (_, j): Spot => [
				x0 + line,
				y0 + j * HILL + (i % 2 ? 0 : HILL * 0.25)
			])
		)
		.filter((spot) => contains(inner, spot) && distanceToEdge(spot, inner) >= 8.2)
		.map((spot) => ({ spot, row: Math.floor(depthOf(spot) / BAND) }))
		.sort((a, b) => depthOf(a.spot) - depthOf(b.spot));
}

/** Sehelai daun yang melengkung, relatif terhadap pangkal rumpun. */
function blade(lean: number, height: number, droop: number, width: number): string {
	const tip = [lean, -height * (1 - droop)];
	const bend = [lean * 0.42, -height * (1 + droop * 0.35)];
	return `q${[bend[0], bend[1], tip[0], tip[1]].map(round).join(' ')}q${[
		bend[0] + width - tip[0],
		bend[1] + width * 0.4 - tip[1],
		width - tip[0],
		-tip[1]
	]
		.map(round)
		.join(' ')}z`;
}

/** Malai: tangkai pendek dengan bulir yang menggantung bila sudah berisi. */
function panicle(x: number, height: number, side: number, ripe: boolean): string {
	const [out, drop] = ripe ? [9 * side, 9] : [3 * side, -7];
	const from = `m${round(x)} ${round(-height)}`;
	return ripe
		? `${from}q${round(out * 0.7)} -7 ${round(out)} ${drop}q${round(-1.6 * side)} 2.4 ${round(-2.6 * side)} 0q${round(-1 * side)} -7 ${round(-6.4 * side)} -9zm${round(-x)} ${round(height)}`
		: `${from}q${round(out - 1.6)} ${round(drop * 0.6)} ${round(out)} ${drop}q2.2 3 ${round(1.4 - out)} ${-drop}zm${round(-x)} ${round(height)}`;
}

/** Nada gelap, sedang, terang, lalu bulir; tiap isi berupa path relatif satu rumpun. */
function tuft({ stage, days }: Growth, variant: number): string[] {
	const flip = variant % 2 ? -1 : 1;
	const vary = 1 + (variant - 1) * 0.07;
	if (stage === 'panen') {
		return [
			'm-3 0l.6 -6 1.8 0 .4 6zm3.4 1l.4 -7 1.8 0 .2 7z',
			`m-1 .6l${-flip} -7.4 1.8 0 1 7.4zm3 0l${flip} -5.6 1.8 0 -.8 5.6z`
		];
	}
	const height = (9 + 25 * (1 - Math.exp(-Math.max(0, days) / 34))) * vary;
	const spread = height * (stage === 'vegetatif' ? 0.5 : 0.42);
	const young = days < 12;
	const leaf = (lean: number, tall: number, droop: number) =>
		blade(lean * spread * flip, height * tall, droop, young ? 1.5 : 2.1);
	if (young) return [leaf(0.55, 0.8, 0.12), leaf(-0.1, 1, 0), leaf(-0.6, 0.78, 0.12)];
	const body = [
		leaf(1.05, 0.78, 0.3) + leaf(0.62, 0.98, 0.14) + leaf(-0.95, 0.72, 0.34),
		leaf(0.24, 1.08, 0.04) + leaf(-0.6, 0.95, 0.16) + leaf(1.15, 0.5, 0.42),
		leaf(-0.2, 1.12, 0.03) + leaf(-1.1, 0.55, 0.4) + leaf(0.45, 0.74, 0.12)
	];
	if (stage === 'generatif') {
		body.push(panicle(-3, height * 0.86, -1, false) + panicle(2, height * 0.94, 1, false));
	}
	if (stage === 'pemasakan') {
		body.push(panicle(1, height * 0.84, 1, true) + panicle(-1, height * 0.76, -1, true));
	}
	return body;
}

function riceColors({ stage }: Growth, leaf: string): string[] {
	if (stage === 'panen') return ['#b08c45', '#dcc07a'];
	const base = stage === 'pemasakan' ? mix(leaf, '#d9b23c', 0.45) : leaf;
	return [
		mix(base, '#12301f', 0.42),
		mix(base, '#1d4a24', 0.08),
		mix(base, '#f4f59a', 0.3),
		stage === 'pemasakan' ? '#f0b429' : '#e9e3a8'
	];
}

// ---------------------------------------------------------------------------------------------
// Balok tanah

/** Tinggi tiap lapisan dari alas. */
const BASE = 14;
const MUD = 31.6;
const WATER = 35.4;
const TOP = 40.5;

/** Tinggi batas lapisan yang sedikit bergelombang, supaya terlihat seperti tanah. */
const wave = (at: number) => Math.sin(at * 0.087) * 1.26 + Math.sin(at * 0.213 + 1) * 0.9;

/**
 * Sisi petak yang menghadap kita, dari `low` sampai `high`. Tiap sisi dipecah pendek supaya
 * batasnya bisa bergelombang atau bergerigi. `inward`: dinding dalam pematang.
 */
function walls(
	ring: Ring,
	low: (at: number, i: number) => number,
	high: (at: number, i: number) => number,
	base: string,
	step = 11.4,
	inward = false
): Shape[] {
	const colors = tones(base);
	let walked = 0;
	const faces = normalsOf(ring).flatMap(([nx, ny], i) => {
		const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
		const normal: Spot = inward ? [-nx, -ny] : [nx, ny];
		const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const start = walked;
		walked += length;
		if (!facesViewer(normal) || length < 0.01) return [];
		const parts = Math.max(1, Math.round(length / step));
		const side = (z: typeof low) =>
			Array.from({ length: parts + 1 }, (_, part): Flat => {
				const t = part / parts;
				const spot: Spot = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
				return iso(spot, z(start + length * t, part));
			});
		return [
			{
				d: pathOf([...side(high), ...side(low).reverse()]),
				shade: shadeOf(normal),
				depth: depthOf(a) + depthOf(b)
			}
		];
	});
	// Sisi dengan nada sama cukup satu path.
	const byShade = groupBy(
		faces.sort((a, b) => a.depth - b.depth),
		({ shade }) => shade
	);
	return [...byShade].map(([shade, list]) => ({
		d: list.map(({ d }) => d).join(''),
		fill: colors[shade]
	}));
}

/** Pengganti `Map.groupBy`, yang belum ada di Chrome sebelum 117 dan iOS sebelum 17.4. */
function groupBy<T, K>(items: T[], keyOf: (item: T) => K): Map<K, T[]> {
	const groups = new Map<K, T[]>();
	for (const item of items) {
		const key = keyOf(item);
		const group = groups.get(key);
		if (group) group.push(item);
		else groups.set(key, [item]);
	}
	return groups;
}

/** Satu petak sawah utuh. Titik (0, 0) ada di tengah alasnya. */
export function plotBlock(
	shape: Ring,
	{ growth, leaf, problem }: PlotLook
): {
	shapes: Shape[];
	/** Tempat patok papan keadaan: titik paling kiri di atas pematang. */
	pole: Flat;
} {
	const { stage } = growth;
	const dry = stage === 'panen' || stage === 'pemasakan';
	const { outer, inner } = blockRings(shape);
	const edge = soften(outer, 11.4);
	const basin = soften(inner, 7.6);
	const path = (by: number) => onFloor(soften(inset(outer, by), 8.9), TOP);
	const hole = (ring: Ring) => onFloor(ring.toReversed(), TOP);

	/** Petak tanpa data digambar pucat, supaya tidak terlihat sehat. */
	const paint = (color: string, t = 0.68) => (leaf ? color : mix(color, '#c9cdc6', t));
	const subsoil = paint('#b98f5e');
	const grass = paint('#8fb548');

	const hills = hillsAt(inner);
	const rows = groupBy(hills, ({ row }) => row);
	const colors = riceColors(growth, leaf ?? '#a3ad9d').map((color) => paint(color, 0.3));
	const bodies = [0, 1, 2, 3].map((variant) => tuft(growth, variant));

	const mudWalls = walls(
		edge,
		(at) => BASE + wave(at),
		() => MUD,
		problem ? '#c8402c' : paint('#6f4e33')
	);
	const shapes: Shape[] = [
		{ d: onFloor(soften(grow(outer, 14), 20)), fill: '#1d3b2a', opacity: 0.07 },
		{ d: onFloor(soften(grow(outer, 6.3), 15)), fill: '#1d3b2a', opacity: 0.12 },
		...walls(
			edge,
			() => 0,
			(at) => BASE + 0.8 + wave(at),
			subsoil
		),
		...mudWalls,
		...(problem ? mudWalls.map(({ d }) => ({ d, fill: '#ff9a7a', class: 'glow' })) : []),
		pebbles(edge, mix(subsoil, '#fff3dc', 0.45)),
		...walls(
			edge,
			() => MUD - 0.5,
			() => TOP,
			paint('#a67c4e')
		),
		{
			d: onFloor(basin, WATER),
			fill: paint(dry ? '#a78455' : stage === 'lahan' ? '#a8936c' : '#9cc4bd')
		},
		...(dry ? [] : [{ d: glints(inner), fill: paint('#d9ebe4') }]),
		...walls(
			basin,
			() => WATER,
			() => TOP,
			paint('#8a6642'),
			11.4,
			true
		),
		{ d: onFloor(edge, TOP) + hole(basin), fill: mix(grass, '#fff6c8', 0.22) },
		{ d: path(3.3) + hole(soften(inset(outer, 7.8), 8.9)), fill: paint('#d8bd86') },
		// Rumput yang menjuntai di tepi pematang.
		...walls(
			edge,
			(_, i) => TOP - 2 - (i % 2 ? 4.6 : 0.8) * (0.6 + scatter(i) * 0.7),
			() => TOP + 0.4,
			grass,
			4.3
		)
	];
	if (stage !== 'lahan') {
		shapes.push({
			d: hills.map(({ spot: [x, y] }) => onFloor(circle(x, y, dry ? 5 : 6.8, 8), WATER)).join(''),
			fill: mix(dry ? '#8a6a3f' : '#3d6b58', '#ffffff', leaf ? 0 : 0.45),
			opacity: 0.45
		});
		for (const [row, list] of [...rows].sort(([a], [b]) => a - b)) {
			colors.forEach((fill, tone) => {
				const d = list
					.map(({ spot }, i) => {
						const body = bodies[Math.floor(scatter(row * 31 + i) * 4)][tone];
						return body ? `${pathOf([iso(spot, WATER)], false)}${body}` : '';
					})
					.join('');
				if (d) shapes.push({ d, fill });
			});
		}
	}
	const left = edge.reduce((a, b) => (iso(b)[0] < iso(a)[0] ? b : a));
	const [x, y] = iso(left, TOP);
	return { shapes, pole: [round(x + 5), round(y)] };
}

/** Batu kecil di lapisan bawah pada sisi yang terlihat. */
function pebbles(ring: Ring, fill: string): Shape {
	const d = normalsOf(ring)
		.map((normal, i) => {
			const [[ax, ay], [bx, by]] = [ring[i], ring[(i + 1) % ring.length]];
			const count = Math.floor(Math.hypot(bx - ax, by - ay) / 16.4);
			if (count < 2 || !facesViewer(normal)) return '';
			return Array.from({ length: count }, (_, n) => {
				const t = (n + 0.3 + scatter(n + i * 7) * 0.5) / count;
				const z = 2.5 + scatter(n * 5 + i) * 7.6;
				const [x, y] = iso([ax + (bx - ax) * t, ay + (by - ay) * t], z);
				const size = round(1 + scatter(n + 40) * 1.3);
				const flat = round(size * 0.7);
				return `M${round(x - size)} ${round(y)}a${size} ${flat} 0 1 0 ${round(size * 2)} 0a${size} ${flat} 0 1 0 ${round(-size * 2)} 0z`;
			}).join('');
		})
		.join('');
	return { d, fill, opacity: 0.6 };
}

/** Kilau air di antara baris padi. */
function glints(inner: Ring): string {
	const { left, top, w, d } = boundsOf(inner);
	return Array.from({ length: 26 }, (_, i): Spot => [
		left + scatter(i) * w,
		top + scatter(i * 3 + 9) * d
	])
		.filter((spot) => contains(inner, spot) && distanceToEdge(spot, inner) > 9)
		.map((spot, i) => {
			const [x, y] = iso(spot, WATER);
			const half = round(4 + scatter(i + 70) * 5);
			return `M${round(x - half)} ${round(y)}q${half} -1.6 ${round(half * 2)} 0q${-half} 1.6 ${round(-half * 2)} 0z`;
		})
		.join('');
}
