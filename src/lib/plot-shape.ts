import { cornersOf, crossesItself } from './geo.ts';
import { boundsOf, centerOf, oriented, signedArea, type Ring, type Spot } from './iso.ts';
import type { Polygon } from './types.ts';

type Mapped = { geojson_data: Polygon; wide_m2: number };

/** Petak yang lebih panjang dari ini dipendekkan di gambar, supaya padinya tetap terlihat. */
const MAX_ASPECT = 4;

/** Douglas-Peucker untuk garis terbuka. */
function simplify(line: Ring, tolerance: number): Ring {
	if (line.length < 3) return line;
	const [[ax, ay], [bx, by]] = [line[0], line[line.length - 1]];
	const length = Math.hypot(bx - ax, by - ay);
	let far = 0;
	let at = 0;
	line.forEach(([x, y], i) => {
		const distance = length
			? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length
			: Math.hypot(x - ax, y - ay);
		if (distance > far) [far, at] = [distance, i];
	});
	if (far <= tolerance) return [line[0], line[line.length - 1]];
	return [
		...simplify(line.slice(0, at + 1), tolerance).slice(0, -1),
		...simplify(line.slice(at), tolerance)
	];
}

/** Memendekkan bentuk memanjang di arah panjangnya saja. */
function shorten(ring: Ring, maxAspect: number): Ring {
	const [cx, cy] = centerOf(ring);
	const turned = (angle: number, points: Ring): Ring => {
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
		return points.map(([x, y]) => [x * cos + y * sin, y * cos - x * sin]);
	};
	const centered = ring.map(([x, y]): Spot => [x - cx, y - cy]);
	const best = ring
		.map(([x, y], i) => {
			const [nextX, nextY] = ring[(i + 1) % ring.length];
			const angle = Math.atan2(nextY - y, nextX - x);
			const { w, d } = boundsOf(turned(angle, centered));
			return { angle, w, d };
		})
		.reduce((a, b) => (b.w * b.d < a.w * a.d ? b : a));
	const { angle, w, d } = best;
	if (Math.max(w, d) <= Math.min(w, d) * maxAspect) return ring;
	const scale = (Math.min(w, d) * maxAspect) / Math.max(w, d);
	const squeezed = turned(angle, centered).map(([x, y]): Spot =>
		w > d ? [x * scale, y] : [x, y * scale]
	);
	return turned(-angle, squeezed).map(([x, y]) => [x + cx, y + cy]);
}

/** Batas petak dalam meter dari `origin`. Batas yang rusak diganti persegi seluas petaknya. */
export function shapeOf(zone: Mapped, maxAspect = MAX_ASPECT, origin?: Spot): Ring {
	const corners = cornersOf(zone.geojson_data).filter((point) => point.every(Number.isFinite));
	const [lng0, lat0] = origin ?? corners[0] ?? [0, 0];
	const perLng = 111_320 * Math.cos((lat0 * Math.PI) / 180);
	const flat = corners.map(([lng, lat]): Spot => [(lng - lng0) * perLng, (lat0 - lat) * 110_600]);
	const { left, top, w, d } = boundsOf(flat.length > 0 ? flat : [[0, 0]]);
	if (flat.length >= 3 && !crossesItself(corners)) {
		// Dibelah di titik terjauh dari titik pertama, karena garis tertutup tidak punya ujung.
		const away = flat.map(([x, y]) => Math.hypot(x - flat[0][0], y - flat[0][1]));
		const half = away.indexOf(Math.max(...away));
		const tolerance = Math.hypot(w, d) * 0.02;
		const ring = [
			...simplify(flat.slice(0, half + 1), tolerance).slice(0, -1),
			...simplify([...flat.slice(half), flat[0]], tolerance).slice(0, -1)
		];
		if (ring.length >= 3 && Math.abs(signedArea(ring)) > w * d * 0.02) {
			return shorten(oriented(ring), maxAspect);
		}
	}
	const side = Math.sqrt(Math.max(zone.wide_m2, 1));
	const [x, y] = [left + w / 2 - side / 2, top + d / 2 - side / 2];
	return [
		[x, y],
		[x + side, y],
		[x + side, y + side],
		[x, y + side]
	];
}

const move = (ring: Ring, dx: number, dy: number): Ring => ring.map(([x, y]) => [x + dx, y + dy]);

/** Kotak pembatas dua petak yang bertindihan lebih dari `limit` luas petak yang kecil. */
function overlaps(rings: Ring[], limit = 0.45): boolean {
	const boxes = rings.map(boundsOf);
	return boxes.some((a, i) =>
		boxes.slice(i + 1).some((b) => {
			const w = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
			const d = Math.min(a.top + a.d, b.top + b.d) - Math.max(a.top, b.top);
			return w > 0 && d > 0 && w * d > limit * Math.min(a.w * a.d, b.w * b.d);
		})
	);
}

/** Merapatkan jarak kosong di satu arah, tanpa mengubah urutan petak. */
function closeGaps(rings: Ring[], axis: 0 | 1, maxGap: number): { rings: Ring[]; moved: boolean } {
	const spans = rings
		.map((ring, i) => {
			const values = ring.map((spot) => spot[axis]);
			return { i, from: Math.min(...values), to: Math.max(...values) };
		})
		.sort((a, b) => a.from - b.from);
	const shifts: number[] = [];
	let end = spans[0].from;
	let shift = 0;
	let moved = false;
	for (const { i, from, to } of spans) {
		if (from - end > maxGap) {
			shift += from - end - maxGap;
			moved = true;
		}
		end = Math.max(end, to);
		shifts[i] = shift;
	}
	return {
		rings: rings.map((ring, i) =>
			move(ring, axis === 0 ? -shifts[i] : 0, axis === 1 ? -shifts[i] : 0)
		),
		moved
	};
}

/** Jalan terakhir: petak dijajarkan dalam baris, urutannya tetap dari utara lalu barat. */
function inRows(rings: Ring[]): Ring[] {
	const columns = Math.ceil(Math.sqrt(rings.length));
	const sizes = rings.map((ring) => Math.sqrt(signedArea(ring)));
	const largest = Math.max(...sizes);
	const order = rings
		.map((ring, i) => ({ i, at: centerOf(ring) }))
		.sort((a, b) => a.at[1] - b.at[1]);
	const placed: Ring[] = [];
	for (let row = 0; row * columns < order.length; row++) {
		order
			.slice(row * columns, (row + 1) * columns)
			.sort((a, b) => a.at[0] - b.at[0])
			.forEach(({ i }, column) => {
				const { left, top, w, d } = boundsOf(rings[i]);
				const scale = Math.max(0.7, sizes[i] / largest) / Math.max(w, d);
				placed[i] = rings[i].map(([x, y]) => [
					(x - left - w / 2) * scale + column * 1.16,
					(y - top - d / 2) * scale + row * 1.16
				]);
			});
	}
	return placed;
}

/**
 * Letak semua petak di satu hamparan. Letak nisbinya dari batas asli; jarak yang jauh dirapatkan,
 * dan bila petaknya bertindihan atau ada yang jadi terlalu kecil, dijajarkan rapi.
 */
export function arrangeFields(zones: Mapped[]): { rings: Ring[]; tidied: boolean } {
	if (zones.length === 0) return { rings: [], tidied: false };
	const origin = zones
		.flatMap(({ geojson_data }) => cornersOf(geojson_data))
		.find((point) => point.every(Number.isFinite));
	const rings = zones.map((zone) => shapeOf(zone, MAX_ASPECT, origin));
	if (rings.length === 1) return { rings, tidied: false };
	if (overlaps(rings)) return { rings: inRows(rings), tidied: true };

	const sizes = rings.map((ring) => Math.sqrt(signedArea(ring))).sort((a, b) => a - b);
	const maxGap = sizes[Math.floor(sizes.length / 2)] * 0.6;
	const across = closeGaps(rings, 0, maxGap);
	const both = closeGaps(across.rings, 1, maxGap);
	const { w, d } = boundsOf(both.rings.flat());
	// Dijajarkan hanya bila petak terkecil jelas jadi lebih besar daripada di letak aslinya.
	if (sizes[0] < ((w + d) * 0.3) / Math.ceil(Math.sqrt(rings.length))) {
		return { rings: inRows(rings), tidied: true };
	}
	return { rings: both.rings, tidied: across.moved || both.moved };
}
