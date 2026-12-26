import { box, extrude, iso, onFloor, pathOf, round, type Shape, type Spot } from './iso.ts';

/** Tanda kampung di tepi hamparan. `at` adalah titik tengah alasnya, `k` skalanya. */
type Item = (at: Spot, k: number) => Shape[];

const shade = ([x, y]: Spot, rx: number, ry = rx * 0.5): Shape => {
	const [cx, cy] = iso([x, y]);
	return {
		d: `M${round(cx - rx)} ${round(cy)}a${round(rx)} ${round(ry)} 0 1 0 ${round(rx * 2)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-rx * 2)} 0z`,
		fill: '#3d5a24',
		opacity: 0.28
	};
};

/** Daun melengkung dari pucuk ke ujung `dx, dy`. Daun yang hampir tegak menebal ke samping. */
function frond(x: number, y: number, dx: number, dy: number, arch: number, thick: number): string {
	const upright = Math.abs(dx) < Math.abs(dy) * 0.3;
	const [outX, outY] = upright ? [-thick * 0.8, dy * 0.45] : [dx * 0.42, dy * 0.4 - arch];
	const [backX, backY] = upright
		? [thick * 0.8, -dy * 0.55]
		: [-dx * 0.5, -dy * 0.62 - arch + thick];
	return `M${round(x)} ${round(y)}q${round(outX)} ${round(outY)} ${round(dx)} ${round(dy)}q${round(backX)} ${round(backY)} ${round(-dx)} ${round(-dy)}z`;
}

const coconut: Item = (at, k) => {
	const [x, y] = iso(at);
	const top = [x + 5 * k, y - 45 * k] as const;
	const trunk = `M${round(x - 2.2 * k)} ${round(y)}Q${round(x - 1 * k)} ${round(y - 24 * k)} ${round(top[0] - 1.2 * k)} ${round(top[1])}l${round(2.4 * k)} 0Q${round(x + 2.6 * k)} ${round(y - 22 * k)} ${round(x + 2.4 * k)} ${round(y)}z`;
	const rings = [8, 15, 22, 29, 36]
		.map(
			(up) =>
				`M${round(x + (up * 0.075 - 1.6) * k)} ${round(y - up * k)}l${round(3.2 * k)} ${round(0.8 * k)}`
		)
		.join('');
	const back = [
		[-17, -5, 7],
		[16, -8, 7],
		[2, -17, 3]
	];
	const front = [
		[-20, 7, 10],
		[-11, 15, 10],
		[21, 4, 10],
		[13, 14, 10],
		[-9, -13, 5],
		[11, -14, 5]
	];
	const leaves = (list: number[][]) =>
		list.map(([dx, dy, arch]) => frond(top[0], top[1], dx * k, dy * k, arch * k, 5.5 * k)).join('');
	return [
		shade(at, 11 * k),
		{ d: trunk, fill: '#9a7048' },
		{ d: rings, stroke: '#6f4c2d', width: 0.6 },
		{ d: leaves(back), fill: '#2f6a37' },
		{ d: leaves(front), fill: '#4b8f3f' },
		{
			d: `M${round(top[0] - 2 * k)} ${round(top[1] + 2 * k)}h0m${round(4 * k)} ${round(0.6 * k)}h0`,
			stroke: '#c9922e',
			width: 3.6 * k
		}
	];
};

const banana: Item = (at, k) => {
	const [x, y] = iso(at);
	const leaf = (dx: number, dy: number, arch: number) =>
		frond(x, y - 12 * k, dx * k, dy * k, arch * k, 10 * k);
	return [
		shade(at, 8 * k),
		{
			d: `M${round(x - 1.8 * k)} ${round(y)}l${round(0.6 * k)} ${round(-14 * k)}h${round(2.4 * k)}l${round(0.6 * k)} ${round(14 * k)}z`,
			fill: '#a3b45a'
		},
		{ d: leaf(-13, -9, 4) + leaf(12, -11, 4) + leaf(1, -20, 1), fill: '#4d9140' },
		{ d: leaf(-13, 3, 8) + leaf(13, 1, 8), fill: '#76b04a' }
	];
};

const bush: Item = (at, k) => {
	const [x, y] = iso(at);
	const blob = (dx: number, dy: number, r: number) =>
		`M${round(x + (dx - r) * k)} ${round(y - dy * k)}a${round(r * k)} ${round(r * k)} 0 1 1 ${round(r * 2 * k)} 0a${round(r * k)} ${round(r * 0.8 * k)} 0 1 1 ${round(-r * 2 * k)} 0z`;
	return [
		shade(at, 9 * k),
		{ d: blob(-4, 4, 5) + blob(5, 4, 5) + blob(0, 8, 6), fill: '#4b8a3d' },
		{ d: blob(-2, 9.5, 3.4) + blob(-5, 5.5, 2.4), fill: '#7bb050' }
	];
};

/** Gubuk sawah: panggung bambu beratap rumbia, terbuka di sisi yang terlihat. */
const hut: Item = ([cx, cy], k) => {
	const [w, d] = [25 * k, 17 * k];
	const [x, y] = [cx - w / 2, cy - d / 2];
	const [floor, eave, ridge, over] = [8 * k, 23 * k, 37 * k, 4.5 * k];
	const post = (px: number, py: number, from = 0) =>
		pathOf([iso([px, py], from), iso([px, py], eave + 1)], false);
	const west = x - over;
	const east = x + w + over;
	const south = y + d + over;
	const north = y - over;
	const slope = [
		iso([west, cy], ridge),
		iso([east, cy], ridge),
		iso([east, south], eave),
		iso([west, south], eave)
	];
	const thatch = [0.14, 0.28, 0.42, 0.56, 0.7, 0.84]
		.map((t) => {
			const at = west + (east - west) * t;
			return pathOf([iso([at, cy], ridge - 1), iso([at, south], eave)], false);
		})
		.join('');
	return [
		{ d: onFloor(box(x - 3 * k, y - 1 * k, w + 9 * k, d + 7 * k)), fill: '#3d5a24', opacity: 0.25 },
		{ d: post(x, y) + post(x + w, y), stroke: '#6b4526', width: 1.7 * k },
		...extrude(
			box(x, y, w, d),
			floor - 2 * k,
			2.4 * k,
			['#8f6234', '#8f6234', '#b5834a', '#b5834a'],
			'#dbb06f'
		),
		{ d: post(x, y + d) + post(x + w, y + d), stroke: '#7d5430', width: 1.9 * k },
		// Bagian dalam atap terlihat dari sisi timur yang terbuka.
		{
			d: pathOf([iso([east, cy], ridge), iso([east, south], eave), iso([east, north], eave)]),
			fill: '#7c5226'
		},
		{ d: pathOf(slope), fill: '#dda94f' },
		{ d: thatch, stroke: '#b9823a', width: 0.8 * k },
		{
			d: pathOf(
				[iso([west, south], eave), iso([east, south], eave), iso([east, cy], ridge)],
				false
			),
			stroke: '#94642b',
			width: 1.3 * k
		},
		{
			d: pathOf([iso([west, cy], ridge), iso([east, cy], ridge)], false),
			stroke: '#f0c878',
			width: 2 * k
		}
	];
};

/** `w` dan `h`: ruang yang ditempati di layar pada skala 1, dari titik tengah alas ke atas. */
export const VILLAGE = {
	hut: { draw: hut, w: 46, h: 46 },
	coconut: { draw: coconut, w: 44, h: 66 },
	banana: { draw: banana, w: 28, h: 34 },
	bush: { draw: bush, w: 20, h: 16 }
} satisfies Record<string, { draw: Item; w: number; h: number }>;
