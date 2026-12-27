import {
	boundsOf,
	box,
	centerOf,
	depthOf,
	extrude,
	FLOOR_TO_WIDTH,
	inset,
	iso,
	mix,
	normalsOf,
	onFloor,
	pathOf,
	round,
	scatter,
	soften,
	signedArea,
	type Flat,
	type Ring,
	type Shape,
	type Spot
} from './iso.ts';
import { drawPaddy, plantRows, type Growth, type PlotLook } from './paddy.ts';
import { drawMast, type Lamp } from './tools.ts';
import { VILLAGE } from './village.ts';

interface FieldLook extends PlotLook {
	id: string;
	/** Batas petak dari `arrangeFields`, dalam satuan bebas. */
	ring: Ring;
	/** Tulisan di papan nama, untuk memperkirakan lebarnya. Kosong berarti tanpa papan. */
	sign: string;
	/** Lampu tiang alat; kosong bila petaknya tidak punya alat. */
	lamp?: Lamp;
}

/** Lebar gambar sama dengan lebar layar HP terkecil, jadi satu satuan kira-kira 1 px di sana. */
const WIDTH = 360;
const PAD = 7;
const MARGIN = { north: 33, east: 12, south: 27, west: 15 };
const THICK = 20;

const GLOW = '#d3372f';
export const SURFACE = {
	water: '#8cc5ce',
	mud: '#8f6d49',
	dry: '#d0ad76',
	unknown: '#c5cdc6'
};
const EARTH = {
	topsoil: ['#5f3c22', '#6f4829', '#8f5f38', '#8f5f38'],
	subsoil: ['#946a40', '#a4764a', '#c4915d', '#c4915d']
};

export const surfaceOf = (growth: Growth, known: boolean): string =>
	growth.stage === 'panen'
		? SURFACE.dry
		: !known
			? SURFACE.unknown
			: growth.stage === 'pemasakan'
				? SURFACE.mud
				: SURFACE.water;

/** Petak cekung berpematang: dinding dalam terlihat di sisi jauh, lalu air, lalu padi. */
function drawField(field: FieldLook, ring: Ring, k: number): Shape[] {
	const { growth } = field;
	const bund = 4.4 * Math.min(k, 1.5);
	const rise = 2 * Math.min(k, 1.4);
	const deep = 3.4 * Math.min(k, 1.4);
	const bed = inset(ring, bund);
	const inner = soften(bed, 6 * k);
	const drop = deep * 1.225;
	// Pinggir jauh bergeser sejauh dalamnya cekungan, sehingga dinding dalamnya tampak.
	const floor = inset(
		inner,
		normalsOf(inner).map(([nx, ny]) => Math.max(0, -(nx + ny)) * drop)
	);
	const pale = field.leaf === null && growth.stage !== 'panen';
	const surface = surfaceOf(growth, !pale);
	const rows = plantRows(inset(bed, bund * 0.7), 9 * k, 4.6 * k);
	const level = rise - deep;
	const wet = surface === SURFACE.water || surface === SURFACE.unknown;
	const planted = growth.stage !== 'lahan';
	const line = (row: Spot[]) => pathOf([iso(row[0], level), iso(row.at(-1)!, level)], false);
	return [
		...extrude(
			soften(ring, 7 * k),
			0,
			rise,
			pale
				? ['#7f8571', '#878d78', '#979d86', '#979d86']
				: ['#5f7a35', '#68853a', '#7b9843', '#7b9843'],
			pale ? '#b9beaa' : '#9dbb58'
		),
		// Jalur yang biasa diinjak di tengah pematang.
		{
			d: onFloor(soften(inset(ring, bund * 0.48), 6 * k), rise),
			stroke: pale ? '#cfccbd' : '#dcbd85',
			width: bund * 0.42
		},
		{ d: onFloor(inner, rise), fill: pale ? '#96937f' : '#7a5836' },
		{ d: onFloor(floor, rise), fill: surface },
		...(wet
			? [
					// Bayangan rumpun di air, lalu pantulan langit di sela barisnya.
					{
						d: planted ? rows.map(line).join('') : '',
						stroke: mix(surface, '#2b5a4a', 0.55),
						width: 2.6 * k,
						opacity: 0.55
					},
					{
						d: rows
							.slice(1)
							.filter((_, i) => i % 2 === 0)
							.map((row, i) => {
								const from = 0.12 + 0.5 * scatter(i + ring.length);
								const at = (t: number): Flat => {
									const [ax, ay] = iso(row[0], level);
									const [bx, by] = iso(row.at(-1)!, level);
									return [ax + (bx - ax) * t, ay + (by - ay) * t - 2.4 * k];
								};
								return pathOf([at(from), at(from + 0.26)], false);
							})
							.join(''),
						stroke: '#eefafa',
						width: 1.1 * k,
						opacity: 0.9
					}
				]
			: []),
		...drawPaddy(rows, level, { height: 14 * k, width: 4 * k }, field)
	];
}

interface Sign {
	id: string;
	left: number;
	right: number;
	top: number;
	bottom: number;
	/** Pangkal tiang di pematang petaknya sendiri. */
	foot: Flat;
}

/** Papan: ikon di atas nama. Sama dengan ukuran sentuh terkecil, dalam satuan gambar 360 px. */
const SIGN_HEIGHT = 52;
/** Jarak minimal antarpapan supaya jempol tidak salah pencet. */
const SIGN_GAP = 9;
const signWidth = (name: string) => Math.max(56, name.length * 8.6 + 14);

/** Semua urutan sebuah daftar pendek. */
const permutations = <T>(list: T[]): T[][] =>
	list.length < 2
		? [list]
		: list.flatMap((item) =>
				permutations(list.filter((other) => other !== item)).map((rest) => [item, ...rest])
			);

/**
 * Letak papan nama. Tiangnya di salah satu sudut pematang petak sendiri, paling baik sudut belakang.
 * Dipilih tempat yang paling sedikit menutupi padi, terutama padi petak lain, supaya tidak ada papan
 * yang tampak milik tetangganya.
 */
export function placeSigns(
	fields: { id: string; sign: string; corners: Flat[]; plants: Flat[] }[],
	from: number
): Sign[] {
	const spans = new Map(fields.map((field) => [field, boundsOf(field.plants)]));
	const options = fields
		.filter(({ sign }) => sign)
		.map((field) => {
			const { id, sign, corners } = field;
			const w = signWidth(sign);
			const pick = (score: (spot: Flat) => number) =>
				corners.reduce((best, spot) => (score(spot) < score(best) ? spot : best));
			const feet: [foot: Flat, cost: number][] = [
				[pick(([, y]) => y), 0],
				[pick(([x]) => x), 2.5],
				[pick(([x]) => -x), 2.5],
				[pick(([, y]) => -y), 3]
			];
			const spots: { cost: number; sign: Sign }[] = [];
			for (const [foot, start] of feet) {
				for (let up = 10; up <= 130; up += 6) {
					for (let lean = 0.1; lean < 0.95; lean += 0.1) {
						const left = foot[0] - w * lean;
						const [right, bottom] = [left + w, foot[1] - up];
						const top = bottom - SIGN_HEIGHT;
						if (left < from + 4 || right > from + WIDTH - 4) continue;
						let cost = start + up * 0.05 + Math.abs(lean - 0.5) * 3;
						for (const other of fields) {
							const span = spans.get(other)!;
							if (right < span.left || left > span.left + span.w) continue;
							const own = other === field;
							let hidden = 0;
							let under = 0;
							let crossed = 0;
							for (const [x, y] of other.plants) {
								if (x < left || x > right || y < top) continue;
								if (!own && y > bottom && y < foot[1] && Math.abs(x - foot[0]) < 7) crossed = 5;
								if (y < bottom + 2) hidden++;
								else if (!own && y < bottom + 50) under++;
							}
							cost += (hidden * (own ? 6 : 24) + under * 9) / other.plants.length + crossed;
						}
						spots.push({ cost, sign: { id, foot, left, right, top, bottom } });
					}
				}
			}
			return spots.sort((a, b) => a.cost - b.cost);
		});

	const meets = (a: Sign, b: Sign) =>
		a.left < b.right + SIGN_GAP &&
		a.right > b.left - SIGN_GAP &&
		a.bottom > b.top - SIGN_GAP &&
		a.top < b.bottom + SIGN_GAP;
	/** Tiang `a` lewat di belakang papan `b`, sehingga tampak terpotong. */
	const cuts = (a: Sign, b: Sign) =>
		a.foot[0] > b.left && a.foot[0] < b.right && a.top < b.top && a.foot[1] > b.top;
	// Papan yang memilih belakangan mendapat sisa tempat, jadi urutan memilihnya ikut dicoba.
	const tried = (options.length <= 4 ? permutations(options) : [options]).map((order) => {
		const signs: Sign[] = [];
		let total = 0;
		for (const spots of order) {
			const spot = spots.find(
				({ sign }) =>
					!signs.some((other) => meets(sign, other) || cuts(sign, other) || cuts(other, sign))
			);
			if (spot) signs.push(spot.sign);
			total += spot?.cost ?? 100;
		}
		return { signs, total };
	});
	return tried.reduce((a, b) => (b.total < a.total ? b : a)).signs;
}

/** Hamparan di atas lempeng tanah: parit di depan, tanda kampung di belakang. */
export function fieldScene(looks: FieldLook[]) {
	const rings = looks.map(({ ring }) => ring);
	const { left, top, w, d } = boundsOf(rings.flat());
	const edge = (WIDTH - PAD * 2) / FLOOR_TO_WIDTH;
	const scale = (edge - MARGIN.north - MARGIN.south - MARGIN.east - MARGIN.west) / (w + d);
	const [slabW, slabD] = [
		w * scale + MARGIN.west + MARGIN.east,
		d * scale + MARGIN.north + MARGIN.south
	];
	const placedRings = rings.map((ring) =>
		ring.map(([x, y]): Spot => [(x - left) * scale + MARGIN.west, (y - top) * scale + MARGIN.north])
	);
	const area = placedRings.reduce((sum, ring) => sum + signedArea(ring), 0);
	/** Rumpun membesar bila petaknya sedikit, supaya jumlahnya tetap wajar. */
	const k = Math.min(2.1, Math.max(1, Math.sqrt(area / 330 / 58)));

	// Lempeng tanah dengan rumput di atasnya.
	const slab = box(0, 0, slabW, slabD);
	const canal = { from: slabD - 19, to: slabD - 9, deep: 4.5 };
	const wall = (x: number, y0: number, y1: number, z0: number, z1: number) =>
		pathOf([iso([x, y0], z1), iso([x, y1], z1), iso([x, y1], z0), iso([x, y0], z0)]);
	const front = (z0: number, z1: number) =>
		pathOf([
			iso([0, slabD], z1),
			iso([slabW, slabD], z1),
			iso([slabW, slabD], z0),
			iso([0, slabD], z0)
		]);
	const pebbles = Array.from({ length: 16 }, (_, i) => {
		const onEast = i % 3 === 2;
		const along = 0.04 + 0.92 * scatter(i + 3);
		const z = -9 - 8.5 * scatter(i + 40);
		const [x, y] = iso(onEast ? [slabW, slabD * along] : [slabW * along, slabD], z);
		return `M${round(x)} ${round(y)}h${round(1.4 + 2 * scatter(i + 60))}`;
	}).join('');
	const tufts = Array.from({ length: 46 }, (_, i): Spot => [
		4 + (slabW - 8) * scatter(i + 100),
		4 + (canal.from - 8) * scatter(i + 200)
	])
		.map((spot) => {
			const [x, y] = iso(spot);
			return `M${round(x)} ${round(y)}l-1.2-2.4M${round(x)} ${round(y)}l.3-3M${round(x)} ${round(y)}l1.6-2`;
		})
		.join('');
	const plankX = slabW * 0.44;
	const land: Shape[] = [
		{
			d: pathOf([
				iso([2, slabD], -THICK - 6),
				iso([slabW, slabD], -THICK - 6),
				iso([slabW, 2], -THICK - 6)
			]),
			fill: '#17402a',
			opacity: 0.18
		},
		{ d: front(-THICK, -7), fill: EARTH.subsoil[3] },
		{ d: wall(slabW, slabD, 0, -THICK, -7), fill: EARTH.subsoil[0] },
		{ d: front(-7, 0), fill: EARTH.topsoil[3] },
		{
			d: pathOf([
				iso([slabW, slabD]),
				iso([slabW, canal.to]),
				iso([slabW, canal.to], -canal.deep),
				iso([slabW, canal.from], -canal.deep),
				iso([slabW, canal.from]),
				iso([slabW, 0]),
				iso([slabW, 0], -7),
				iso([slabW, slabD], -7)
			]),
			fill: EARTH.topsoil[0]
		},
		{ d: pebbles, stroke: '#e3bd8c', width: 1.7, opacity: 0.7 },
		{ d: onFloor(slab), fill: '#b7cf79' },
		{ d: front(-2.2, 0), fill: '#8fae4f' },
		{
			d: wall(slabW, canal.from, 0, -2.2, 0) + wall(slabW, slabD, canal.to, -2.2, 0),
			fill: '#6f9040'
		},
		{ d: tufts, stroke: '#8bab4c', width: 0.8 },
		// Parit: dinding jauh, air, lalu penampang air di tepi lempeng.
		{
			d: pathOf([
				iso([0, canal.from]),
				iso([slabW, canal.from]),
				iso([slabW, canal.from], -canal.deep),
				iso([0, canal.from], -canal.deep)
			]),
			fill: '#7d5532'
		},
		{
			d: pathOf([
				iso([0, canal.from], -canal.deep),
				iso([slabW, canal.from], -canal.deep),
				iso([slabW, canal.to], -canal.deep),
				iso([slabW, canal.to]),
				iso([0, canal.to])
			]),
			fill: '#5fb0c4'
		},
		{ d: wall(slabW, canal.to, canal.from, -canal.deep - 5, -canal.deep), fill: '#3d8ca3' },
		{
			d: [0.08, 0.24, 0.55, 0.7, 0.86]
				.map((t) =>
					pathOf(
						[
							iso([slabW * t, canal.from + 6], -canal.deep),
							iso([slabW * t + 14, canal.from + 6], -canal.deep)
						],
						false
					)
				)
				.join(''),
			stroke: '#d9f3f5',
			width: 1.2
		}
	];
	const plank = extrude(
		box(plankX, canal.from - 3, 8, canal.to - canal.from + 6),
		0,
		1.6,
		['#7d5430', '#7d5430', '#a87843', '#a87843'],
		'#d9ab69'
	);

	/** Tepi kiri gambar; sudut barat daya lempeng adalah titik paling kiri. */
	const from = -PAD - slabD * FLOOR_TO_WIDTH;
	const signs = placeSigns(
		looks.map(({ id, sign }, i) => ({
			id,
			sign,
			corners: inset(placedRings[i], 2.2 * k).map((spot) => iso(spot, 2)),
			plants: plantRows(placedRings[i], 14, 14).flatMap((row) => row.map((spot) => iso(spot, 8)))
		})),
		from
	);

	// Gubuk dan pohon ditaruh di tepi utara dan barat yang paling sedikit tertutup papan nama.
	const spots: Spot[] = [
		...Array.from({ length: 24 }, (_, i): Spot => [
			12 + ((slabW - 24) * i) / 23,
			MARGIN.north * 0.42
		]),
		...Array.from({ length: 9 }, (_, i): Spot => [
			8,
			MARGIN.north + (i * (canal.from - MARGIN.north - 5)) / 8
		])
	];
	const taken: { at: Flat; w: number }[] = [];
	const village = (['hut', 'coconut', 'coconut', 'banana', 'coconut', 'bush', 'bush'] as const)
		.flatMap((name, n) => {
			const { draw, w: itemW, h: itemH } = VILLAGE[name];
			const size = name === 'coconut' ? 0.8 + 0.2 * scatter(n) : 0.92;
			const scored = spots.map((spot, i) => {
				const [x, y] = iso(spot);
				const covered = signs.reduce((sum, sign) => {
					const across = Math.min(x + itemW / 2, sign.right) - Math.max(x - itemW / 2, sign.left);
					const down = Math.min(y, sign.bottom) - Math.max(y - itemH, sign.top);
					return sum + Math.max(0, across) * Math.max(0, down);
				}, 0);
				const crowd = taken.some(
					(other) => Math.abs(other.at[0] - x) < (other.w + itemW * size) * 0.42
				);
				const outside = x - itemW / 2 < from || x + itemW / 2 > from + WIDTH;
				const west = i >= 24 && name === 'hut';
				return {
					spot,
					cost: covered / (itemW * itemH) + scatter(n * 40 + i) * 0.08,
					no: crowd || outside || west
				};
			});
			const best = scored.filter(({ no }) => !no).sort((a, b) => a.cost - b.cost)[0];
			if (!best || best.cost > 0.2) return [];
			taken.push({ at: iso(best.spot), w: itemW * size });
			return [{ depth: depthOf(best.spot), shapes: draw(best.spot, size) }];
		})
		.sort((a, b) => a.depth - b.depth)
		.flatMap(({ shapes }) => shapes);

	/** Tiang alat berdiri di bagian petaknya yang paling sedikit tertutup papan nama. */
	const mastSize = 0.62 * Math.min(k, 1.5);
	const mastSpot = (ring: Ring): Spot => {
		const [cx, cy] = centerOf(ring);
		const covered = (spot: Spot) => {
			const [x, y] = iso(spot);
			return signs.reduce((sum, sign) => {
				const across = Math.min(x + 12, sign.right) - Math.max(x - 12, sign.left);
				const down = Math.min(y, sign.bottom) - Math.max(y - 92 * mastSize, sign.top);
				const pole = Math.abs(x - sign.foot[0]) < 11 && y > sign.bottom && down > -40;
				return sum + Math.max(0, across) * Math.max(0, down) + (pole ? 300 : 0);
			}, 0);
		};
		return [
			[cx, cy] as Spot,
			...ring
				.map(([x, y]): Spot => [cx + (x - cx) * 0.55, cy + (y - cy) * 0.55])
				.toSorted((a, b) => depthOf(b) - depthOf(a))
		].reduce((best, spot) => (covered(spot) < covered(best) ? spot : best));
	};

	const halo = (ring: Ring): Shape[] => [
		{ d: onFloor(inset(ring, -5)), fill: '#ffe9c9' },
		{ d: onFloor(inset(ring, -5)), stroke: GLOW, width: 2.4, class: 'halo' }
	];
	const fields = looks
		.map((look, i) => ({
			id: look.id,
			hit: onFloor(placedRings[i], 4),
			depth: depthOf(centerOf(placedRings[i])),
			shapes: [
				...(look.problem ? halo(placedRings[i]) : []),
				...drawField(look, placedRings[i], k),
				...(look.lamp ? drawMast(mastSpot(placedRings[i]), mastSize, look.lamp) : [])
			]
		}))
		.sort((a, b) => a.depth - b.depth);

	const ceiling = Math.min(
		-6,
		...signs.map((sign) => sign.top - 6),
		...taken.map(({ at }) => at[1] - 60)
	);
	const bottom = iso([slabW, slabD], -THICK)[1] + 8;
	const height = Math.ceil(bottom - ceiling);
	return {
		viewBox: `${round(from)} ${round(ceiling)} ${WIDTH} ${height}`,
		ratio: WIDTH / height,
		land,
		village,
		plank,
		fields,
		signs: signs.map(({ id, left, right, bottom: low, foot }) => {
			// Papan berupa HTML yang ukurannya tetap, jadi ditambatkan pada tiangnya.
			const lean = Math.round(((foot[0] - left) / (right - left)) * 100);
			return {
				id,
				lean,
				left: ((foot[0] - from) / WIDTH) * 100,
				top: ((low - ceiling) / height) * 100,
				pole: pathOf([foot, [foot[0], low - 4]], false)
			};
		})
	};
}
