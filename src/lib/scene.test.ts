/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldScene, placeSigns } from './field-scene.ts';
import { contains } from './geo.ts';
import { boundsOf, box, centerOf, circle, floorAt, iso, signedArea, type Ring } from './iso.ts';
import { blockRings, plotBlock } from './plot-block.ts';
import { plotScene } from './plot-scene.ts';
import { arrangeFields, shapeOf } from './plot-shape.ts';
import { plotLook } from './plot.ts';
import { condition, plot, SEASON, TODAY } from './test-data.ts';
import { drawMeter, drawTool, phShare } from './tools.ts';

const SHAPES: Record<string, Ring> = {
	persegi: box(0, 0, 80, 80),
	pita: box(0, 0, 600, 12),
	miring: [
		[0, 0],
		[900, 300],
		[896, 312],
		[-4, 12]
	],
	bersilang: [
		[0, 0],
		[100, 100],
		[100, 0],
		[0, 100]
	],
	titik: [
		[0, 0],
		[0, 0],
		[0, 0]
	],
	segaris: [
		[0, 0],
		[50, 0],
		[100, 0]
	],
	lancip: [
		[0, 0],
		[200, 6],
		[0, 14]
	],
	hurufL: [
		[0, 0],
		[80, 0],
		[80, 40],
		[40, 40],
		[40, 90],
		[0, 90]
	],
	hurufU: [
		[0, 0],
		[90, 0],
		[90, 80],
		[62, 80],
		[62, 30],
		[28, 30],
		[28, 80],
		[0, 80]
	],
	bintang: [
		[50, 0],
		[60, 40],
		[100, 50],
		[60, 60],
		[50, 100],
		[40, 60],
		[0, 50],
		[40, 40]
	],
	bulat: circle(0, 0, 50, 180)
};
const BROKEN = /NaN|Infinity|undefined|null/;

test('titik layar kembali ke titik denah yang sama', () => {
	const [x, y] = floorAt(iso([12, -7]));
	assert.ok(Math.abs(x - 12) < 1e-9 && Math.abs(y + 7) < 1e-9);
	assert.ok(iso([1, 0])[0] > 0 && iso([1, 0])[1] > 0, 'timur ke kanan bawah');
	assert.ok(iso([0, 1])[0] < 0 && iso([0, 1])[1] > 0, 'selatan ke kiri bawah');
});

test('bentuk petak apa pun menghasilkan gambar yang utuh dan di dalam bingkai', () => {
	for (const [name, meters] of Object.entries(SHAPES)) {
		const { outer, inner } = blockRings(shapeOf(plot(name, meters), 2.2));
		assert.ok(inner.length >= 3 && inner.every((spot) => contains(outer, spot)), name);
		for (const item of [
			plot(name, meters),
			plot(name, meters, [condition(4.9, 1)]),
			plot(name, meters, [condition(6, 1)], { harvest_date: '2026-12-20' })
		]) {
			const look = plotLook(item, SEASON, TODAY);
			const block = plotBlock(shapeOf(item, 2.2), look);
			const scene = plotScene(shapeOf(item, 1.8), look, 'baik');
			assert.doesNotMatch(JSON.stringify([block, scene]), BROKEN, name);
			assert.ok(block.shapes.length < 120, `${name}: ${block.shapes.length} path`);
			const xs = block.shapes.flatMap(({ d }) =>
				[...d.matchAll(/M(-?[\d.]+) /g)].map(([, x]) => Number(x))
			);
			assert.ok(Math.min(...xs) > -150 && Math.max(...xs) < 150, `${name}: keluar bingkai`);
		}
	}
	for (const tool of ['dolomit', 'alat', 'buku'] as const) assert.ok(drawTool(tool).length > 5);
	assert.ok(drawMeter(4.9).length > drawMeter().length, 'tanpa catatan tidak ada jarum');
	assert.deepEqual([phShare(0), phShare(14)], [0, 1]);
});

test('letak nisbi petak yang berdekatan tidak diubah', () => {
	const { rings, tidied } = arrangeFields([
		plot('barat', box(0, 0, 80, 80)),
		plot('timur', box(100, 0, 80, 80)),
		plot('utara', box(0, 100, 80, 80))
	]);
	assert.equal(tidied, false);
	const [west, east, north] = rings.map(centerOf);
	assert.ok(east[0] > west[0] + 90 && Math.abs(east[1] - west[1]) < 1);
	assert.ok(north[1] < west[1] - 90, 'utara harus ke atas');
});

test('petak berjauhan dirapatkan dengan urutan tetap', () => {
	const { rings, tidied } = arrangeFields([
		plot('dekat', box(0, 0, 80, 80)),
		plot('jauh', box(9000, 4000, 80, 80))
	]);
	assert.equal(tidied, true);
	assert.ok(boundsOf(rings.flat()).w < 80 * 2 * 1.5);
	assert.ok(centerOf(rings[1])[0] > centerOf(rings[0])[0]);
	assert.ok(centerOf(rings[1])[1] < centerOf(rings[0])[1]);
});

test('petak bertindihan dijajarkan tanpa saling menutupi', () => {
	const { rings } = arrangeFields([0, 5, 10].map((at) => plot(`petak ${at}`, box(at, at, 80, 80))));
	const boxes = rings.map(boundsOf);
	for (const [i, a] of boxes.entries()) {
		for (const b of boxes.slice(i + 1)) {
			const apart =
				a.left + a.w <= b.left ||
				b.left + b.w <= a.left ||
				a.top + a.d <= b.top ||
				b.top + b.d <= a.top;
			assert.ok(apart);
		}
	}
});

const LAYOUTS: Record<string, [x: number, y: number][]> = {
	satu: [[0, 0]],
	sederet: [0, 1, 2, 3].map((i) => [i * 100, 0]),
	'ke utara': [0, 1, 2, 3].map((i) => [0, i * 100]),
	'dua kali dua': [
		[0, 0],
		[100, 0],
		[0, 100],
		[100, 100]
	]
};
test('papan nama berdiri di petaknya sendiri dan tidak saling berdekatan', () => {
	for (const [name, places] of Object.entries(LAYOUTS)) {
		const plots = places.map(([x, y], i) => plot(`Petak ${i}`, box(x, y, 80, 80)));
		const { rings } = arrangeFields(plots);
		const looks = plots.map((item, i) => ({
			...plotLook(item, SEASON, TODAY),
			id: item.id,
			ring: rings[i],
			sign: item.name
		}));
		const scene = fieldScene(looks);
		assert.equal(scene.signs.length, plots.length, name);
		assert.doesNotMatch(JSON.stringify(scene), BROKEN, name);
		for (const { left, top } of scene.signs) {
			assert.ok(left > 0 && left < 100 && top > 0 && top < 100, name);
		}
	}
	const field = (id: string, x: number) => ({
		id,
		sign: id,
		corners: [
			[x, 0],
			[x + 40, 20],
			[x, 40],
			[x - 40, 20]
		] as [number, number][],
		plants: [[x, 20]] as [number, number][]
	});
	const [a, b] = placeSigns([field('kiri', 100), field('kanan', 130)], 0);
	const gap = Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
	assert.ok(gap >= 8, `jarak papan ${gap}`);
});

test('luas petak positif setelah bentuk rusak diganti', () => {
	for (const [name, meters] of Object.entries(SHAPES)) {
		assert.ok(signedArea(shapeOf(plot(name, meters), 1.8)) > 0, name);
	}
});

test('petak tanpa batas tidak merusak gambar petak lain', () => {
	const good = plot('A', SHAPES.persegi);
	const empty = { type: 'Polygon', coordinates: [] };
	for (const broken of [null, empty]) {
		const bad = { ...good, geojson_data: broken as unknown as typeof good.geojson_data };
		for (const plots of [
			[bad, good],
			[good, bad]
		]) {
			const { rings } = arrangeFields(plots);
			assert.doesNotMatch(JSON.stringify(rings), BROKEN);
			assert.ok(rings.every((ring) => signedArea(ring) > 0));
		}
	}
});
