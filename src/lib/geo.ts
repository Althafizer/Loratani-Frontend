import type { Point, Polygon } from './types.ts';

const MAX_POINTS = 200;

/** Luas dalam m². Cukup teliti untuk petak sawah karena bumi dianggap datar di sekitar petak. */
export function areaM2(points: Point[]): number {
	if (points.length < 3) return 0;
	const [lng0, lat0] = points[0];
	const lat = (lat0 * Math.PI) / 180;
	const metersPerLat = 111_132.92 - 559.82 * Math.cos(2 * lat) + 1.175 * Math.cos(4 * lat);
	const metersPerLng = 111_412.84 * Math.cos(lat) - 93.5 * Math.cos(3 * lat);
	const flat = points.map(([x, y]) => [(x - lng0) * metersPerLng, (y - lat0) * metersPerLat]);

	let sum = 0;
	flat.forEach(([x, y], i) => {
		const [nextX, nextY] = flat[(i + 1) % flat.length];
		sum += x * nextY - nextX * y;
	});
	return Math.abs(sum) / 2;
}

/** Positif bila c di kiri garis a-b, negatif bila di kanan, 0 bila segaris. */
function side(a: Point, b: Point, c: Point): number {
	return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
}

function onSegment(a: Point, b: Point, c: Point): boolean {
	return (
		side(a, b, c) === 0 &&
		c[0] >= Math.min(a[0], b[0]) &&
		c[0] <= Math.max(a[0], b[0]) &&
		c[1] >= Math.min(a[1], b[1]) &&
		c[1] <= Math.max(a[1], b[1])
	);
}

function segmentsMeet(a: Point, b: Point, c: Point, d: Point): boolean {
	if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
	return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
}

/** Benar bila ada sisi yang bersilangan, sehingga bentuknya bukan satu petak. */
export function crossesItself(points: Point[]): boolean {
	const n = points.length;
	for (let i = 0; i < n; i++) {
		for (let j = i + 2; j < n; j++) {
			if (i === 0 && j === n - 1) continue; // Sisi pertama dan terakhir bertetangga.
			if (segmentsMeet(points[i], points[i + 1], points[j], points[(j + 1) % n])) return true;
		}
	}
	return false;
}

/** Titik sudut tanpa titik penutup. Kosong bila batasnya belum ada, supaya petak lain tetap tampil. */
export function cornersOf(polygon: Polygon | null): Point[] {
	return (polygon?.coordinates?.[0] ?? []).slice(0, -1).map(([lng, lat]) => [lng, lat]);
}

export function toPolygon(points: Point[]): Polygon {
	return { type: 'Polygon', coordinates: [[...points, points[0]]] };
}

/** Membaca titik dari isian form. `null` bila isinya bukan daftar koordinat yang benar. */
export function parsePoints(json: string): Point[] | null {
	let value: unknown;
	try {
		value = JSON.parse(json);
	} catch {
		return null;
	}
	if (!Array.isArray(value) || value.length > MAX_POINTS) return null;
	const valid = value.every(
		(point: unknown) =>
			Array.isArray(point) &&
			point.length === 2 &&
			point.every((part) => Number.isFinite(part)) &&
			Math.abs(point[0] as number) <= 180 &&
			Math.abs(point[1] as number) <= 90
	);
	return valid ? (value as Point[]) : null;
}

/** Contoh: 1.250 m², atau 1,25 ha mulai dari 1 hektare. */
export function formatArea(m2: number): string {
	return m2 < 10_000
		? `${Math.round(m2).toLocaleString('id-ID')} m²`
		: `${(m2 / 10_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} ha`;
}

/** Aturan yang sama dengan backend, supaya titik yang diterima di sini juga diterima di sana. */
export function contains(corners: Point[], [x, y]: Point): boolean {
	let inside = false;
	corners.forEach(([xi, yi], i) => {
		const [xj, yj] = corners.at(i - 1)!;
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
	});
	return inside;
}

/** Backend membulatkan titik pengukuran ke 6 angka desimal. */
export const roundPoint = ([lng, lat]: Point): Point => [
	Number(lng.toFixed(6)),
	Number(lat.toFixed(6))
];

/** Titik di dalam zona untuk posisi awal: tengah zona, atau bagian terlebar bila bentuknya cekung. */
export function insidePoint(corners: Point[]): Point {
	const average = (axis: 0 | 1) =>
		corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length;
	const center = roundPoint([average(0), average(1)]);
	if (contains(corners, center)) return center;

	const lats = corners.map(([, lat]) => lat);
	const low = Math.min(...lats);
	const height = Math.max(...lats) - low;
	let best = { width: 0, point: center };
	for (let step = 1; step < 20; step++) {
		const y = low + (height * step) / 20;
		const crossings = corners
			.flatMap(([xi, yi], i) => {
				const [xj, yj] = corners.at(i - 1)!;
				return yi > y !== yj > y ? [((xj - xi) * (y - yi)) / (yj - yi) + xi] : [];
			})
			.sort((a, b) => a - b);
		for (let i = 0; i + 1 < crossings.length; i += 2) {
			const width = crossings[i + 1] - crossings[i];
			if (width > best.width) {
				best = { width, point: roundPoint([crossings[i] + width / 2, y]) };
			}
		}
	}
	return best.point;
}
