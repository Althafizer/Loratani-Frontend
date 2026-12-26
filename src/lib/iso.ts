/**
 * Kamera isometrik (45°/30°) dan benda padat untuk semua gambar sawah. Hanya hitungan, jadi
 * hasilnya sama di server dan di browser.
 *
 * Kamera, empat nada sisi, `extrude`, `loft`, dan `hull` diturunkan dari Anatomy, kit/iso-kit.ts:
 * https://github.com/wheresryan22/anatomy
 *
 * MIT License. Copyright (c) 2026 Ryan
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
 * and associated documentation files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
 * BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

/** Titik di layar, dalam satuan viewBox. */
export type Flat = [x: number, y: number];
/** Titik di lantai: x ke timur (kanan bawah layar), y ke selatan (kiri bawah layar). */
export type Spot = [x: number, y: number];
/** Garis tertutup di lantai. Arah putarnya selalu sama; lihat `oriented`. */
export type Ring = Spot[];

/** Satu elemen `<path>`. */
export interface Shape {
	d: string;
	fill?: string;
	stroke?: string;
	width?: number;
	opacity?: number;
	class?: string;
}

const COS = Math.SQRT1_2;
const RISE = Math.sqrt(3) / 2;

/** Lebar layar dari jumlah sisi timur dan selatan sebuah kotak di lantai. */
export const FLOOR_TO_WIDTH = COS;

export const iso = ([x, y]: Spot, z = 0): Flat => [(x - y) * COS, (x + y) * COS * 0.5 - z * RISE];

/** Kebalikan `iso` di lantai: titik denah yang jatuh di titik layar ini. */
export const floorAt = ([x, y]: Flat): Spot => [(x / 2 + y) / COS, (y - x / 2) / COS];

/** Makin besar makin dekat ke mata, jadi digambar belakangan. */
export const depthOf = ([x, y]: Spot): number => x + y;

export const round = (value: number): number => Math.round(value * 10) / 10 || 0;

export const pathOf = (points: Flat[], closed = true): string =>
	`M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join(' ')}${closed ? 'z' : ''}`;

export const onFloor = (ring: Ring, z = 0): string => pathOf(ring.map((spot) => iso(spot, z)));

export function signedArea(ring: Ring): number {
	return (
		ring.reduce((sum, [x, y], i) => {
			const [nextX, nextY] = ring[(i + 1) % ring.length];
			return sum + x * nextY - nextX * y;
		}, 0) / 2
	);
}

/** Arah putar yang sama untuk semua bentuk, supaya sisi luar selalu dikenali. */
export const oriented = (ring: Ring): Ring => (signedArea(ring) < 0 ? ring.toReversed() : ring);

/** Arah luar tiap sisi; sisi ke-i menghubungkan titik i dan i+1. */
export function normalsOf(ring: Ring): Spot[] {
	return ring.map(([ax, ay], i) => {
		const [bx, by] = ring[(i + 1) % ring.length];
		const length = Math.hypot(bx - ax, by - ay) || 1;
		return [(by - ay) / length, (ax - bx) / length];
	});
}

export const facesViewer = ([nx, ny]: Spot): boolean => nx + ny > 1e-6;

/** 0 (gelap, sisi timur) sampai 3 (terang, sisi selatan yang menghadap kiri layar). */
export const shadeOf = ([nx, ny]: Spot, up = 0): number =>
	Math.min(3, Math.max(0, Math.floor(((ny - nx) * 0.55 + up * 0.62 + 1) * 2)));

/** Benda tegak dari denah. Mengembalikan sisi yang terlihat menurut terangnya, lalu atasnya. */
export function extrude(ring: Ring, z: number, height: number, sides: string[], top: string) {
	const buckets = ['', '', '', ''];
	normalsOf(ring).forEach((normal, i) => {
		if (!facesViewer(normal)) return;
		const a = ring[i];
		const b = ring[(i + 1) % ring.length];
		buckets[shadeOf(normal)] += pathOf([
			iso(a, z + height),
			iso(b, z + height),
			iso(b, z),
			iso(a, z)
		]);
	});
	const shapes: Shape[] = buckets
		.map((d, shade) => ({ d, fill: sides[shade] }))
		.filter(({ d }) => d);
	return [...shapes, { d: onFloor(ring, z + height), fill: top }];
}

/** Benda padat cembung dari beberapa penampang yang jumlah titiknya sama, dari bawah ke atas. */
export function loft(levels: { ring: Ring; z: number }[], base: string, top?: string): Shape[] {
	const sides = ['', '', '', ''];
	for (let level = 0; level + 1 < levels.length; level++) {
		const [low, high] = [levels[level], levels[level + 1]];
		low.ring.forEach((a, i) => {
			const next = (i + 1) % low.ring.length;
			const [b, c, d] = [low.ring[next], high.ring[next], high.ring[i]];
			const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
			const [vx, vy, vz] = [d[0] - a[0], d[1] - a[1], high.z - low.z];
			const normal = [uy * vz, -ux * vz, ux * vy - uy * vx];
			const length = Math.hypot(...normal);
			if (!length) return;
			const [nx, ny, nz] = normal.map((part) => part / length);
			if ((nx + ny) * 0.612 + nz * 0.5 <= 1e-6) return;
			sides[shadeOf([nx, ny], nz)] += pathOf([
				iso(a, low.z),
				iso(b, low.z),
				iso(c, high.z),
				iso(d, high.z)
			]);
		});
	}
	const colors = tones(base);
	const last = levels.at(-1)!;
	return [
		// Alas satu warna di bawah nada sisi menutup celah tipis di antara bidang.
		{
			d: pathOf(hull(levels.flatMap(({ ring, z }) => ring.map((spot) => iso(spot, z))))),
			fill: colors[2]
		},
		...sides.flatMap((d, shade) => (d ? [{ d, fill: colors[shade] }] : [])),
		{ d: onFloor(last.ring, last.z), fill: top ?? mix(base, '#fffdf0', 0.35) }
	];
}

export function hull(points: Spot[]): Ring {
	const sorted = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (list: Spot[]) => {
		const out: Spot[] = [];
		for (const [x, y] of list) {
			while (out.length >= 2) {
				const [[ax, ay], [bx, by]] = out.slice(-2);
				if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0) break;
				out.pop();
			}
			out.push([x, y]);
		}
		return out.slice(0, -1);
	};
	return [...half(sorted), ...half(sorted.toReversed())];
}

export const box = (x: number, y: number, w: number, d: number): Ring => [
	[x, y],
	[x + w, y],
	[x + w, y + d],
	[x, y + d]
];

export const circle = (cx: number, cy: number, r: number, steps = 20): Ring =>
	Array.from({ length: steps }, (_, i) => {
		const angle = (i / steps) * Math.PI * 2;
		return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
	});

/**
 * Menggeser tiap sisi ke dalam sejauh `by` (boleh berbeda per sisi). Bila bentuknya terlalu sempit
 * sampai terbalik, dikecilkan ke arah tengah.
 */
export function inset(ring: Ring, by: number | number[]): Ring {
	const normals = normalsOf(ring);
	const distance = (i: number) => (typeof by === 'number' ? by : by[i]);
	const moved = ring.map(([x, y], i): Spot => {
		const before = (i + ring.length - 1) % ring.length;
		const [ax, ay] = normals[before];
		const [bx, by_] = normals[i];
		const cross = ax * by_ - ay * bx;
		const da = distance(before);
		const db = distance(i);
		if (Math.abs(cross) < 0.05) return [x - bx * db, y - by_ * db];
		const dx = (da * by_ - db * ay) / cross;
		const dy = (db * ax - da * bx) / cross;
		// Sudut yang sangat lancip tidak boleh melompat jauh.
		const limit = Math.min(
			1,
			(3 * Math.max(Math.abs(da), Math.abs(db))) / (Math.hypot(dx, dy) || 1)
		);
		return [x - dx * limit, y - dy * limit];
	});
	if (signedArea(moved) > signedArea(ring) * 0.2) return moved;
	const [cx, cy] = centerOf(ring);
	return ring.map(([x, y]) => [cx + (x - cx) * 0.7, cy + (y - cy) * 0.7]);
}

/** Menumpulkan sudut, karena pematang tanah tidak pernah siku. Jumlah titik hasilnya tetap. */
export function soften(ring: Ring, radius: number): Ring {
	return ring.flatMap((corner, i) => {
		const toward = ([x, y]: Spot): Spot => {
			const [dx, dy] = [x - corner[0], y - corner[1]];
			const t = Math.min(0.4, radius / (Math.hypot(dx, dy) || 1));
			return [corner[0] + dx * t, corner[1] + dy * t];
		};
		const a = toward(ring[(i + ring.length - 1) % ring.length]);
		const b = toward(ring[(i + 1) % ring.length]);
		const at = (t: number): Spot =>
			[0, 1].map(
				(axis) => (1 - t) ** 2 * a[axis] + 2 * t * (1 - t) * corner[axis] + t * t * b[axis]
			) as Spot;
		return [a, at(1 / 3), at(2 / 3), b];
	});
}

/** Titik berat bidang. */
export function centerOf(ring: Ring): Spot {
	const area = signedArea(ring);
	let cx = 0;
	let cy = 0;
	ring.forEach(([x, y], i) => {
		const [nextX, nextY] = ring[(i + 1) % ring.length];
		const cross = x * nextY - nextX * y;
		cx += (x + nextX) * cross;
		cy += (y + nextY) * cross;
	});
	return [cx / (6 * area), cy / (6 * area)];
}

export function boundsOf(points: Spot[]) {
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const [left, top] = [Math.min(...xs), Math.min(...ys)];
	return { left, top, w: Math.max(...xs) - left, d: Math.max(...ys) - top };
}

/** Bilangan 0–1 yang tampak acak tetapi selalu sama, supaya server dan browser menggambar sama. */
export function scatter(seed: number): number {
	const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
	return value - Math.floor(value);
}

/** Mencampur dua warna #RRGGBB; `t` 0 berarti warna pertama. */
export function mix(a: string, b: string, t: number): string {
	const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
	return (
		'#' +
		[0, 1, 2]
			.map((i) =>
				Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

/** Empat nada sisi, dari yang membelakangi cahaya sampai yang terang. */
export const tones = (base: string) =>
	[0.44, 0.3, 0.14, 0].map((share) => mix(base, '#1c1a24', share));
