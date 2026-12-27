/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { box } from './iso.ts';
import {
	advisedNow,
	assess,
	byUrgency,
	farmSentence,
	inPlotWords,
	plotStatus,
	taskOf,
	waitingNote,
	type Plot
} from './plot.ts';
import { condition, plot, SEASON, TODAY } from './test-data.ts';

const none = () => false;
const all = () => true;

const land = box(0, 0, 80, 80);
const healthy = plot('A', land, [condition(6.3, 2, ['Rawat'])]);
const acid = plot('B', land, [condition(4.9, 1, ['Tambahkan dolomit', 'Cek daun'])]);
const old = plot('C', land, [condition(5.8, 9, ['Rawat'])]);
const empty = plot('D', land);
const harvested = plot('E', land, [condition(4, 30)], { harvest_date: '2026-12-20' });

test('urutan tugas: pH bermasalah, saran lain, ukur ulang, belum pernah diukur', () => {
	const ranks = (marked: () => boolean) =>
		[acid, healthy, old, empty, harvested].map((item) => taskOf(item, SEASON, TODAY, marked)?.rank);
	assert.deepEqual(ranks(none), [0, 1, 2, 3, undefined]);
	assert.deepEqual(ranks(all), [undefined, undefined, 2, 3, undefined]);
	assert.equal(taskOf(acid, SEASON, TODAY, none)?.tool, 'dolomit');
	assert.equal(taskOf(acid, SEASON, TODAY, (id) => id === 'Tambahkan dolomit')?.title, 'Cek daun');
	assert.equal(taskOf(empty, { ...SEASON, start_date: '2999-01-01' }, TODAY, none), undefined);
});

test('petak yang tanahnya bermasalah tetap di atas selama ditunggu', () => {
	const names = (mark?: 'selesai') =>
		byUrgency(
			[harvested, empty, old, healthy, acid].map((item) =>
				assess({ ...item, devices: [] }, SEASON, TODAY, () => mark)
			)
		).map(({ plot: { name } }) => name);
	assert.deepEqual(names(), ['B', 'A', 'C', 'D', 'E']);
	assert.deepEqual(names('selesai'), ['B', 'C', 'D', 'E', 'A']);
});

test('catatan harian dari alat tetap memakai saran selama keadaan pH-nya sama', () => {
	const copy = (ph: number) => ({ ...condition(ph, 0), device_node_id: 'alat' });
	const advised = condition(4.9, 1, ['Tambahkan dolomit']);
	assert.equal(advisedNow([copy(5.1), advised]), advised);
	assert.equal(advisedNow([copy(6), advised]), undefined);
	assert.equal(advisedNow([condition(5.1, 0), advised]), undefined);
	// Diperbarui alat sesudah sarannya dibuat: sarannya tidak hilang.
	const updated = { ...advised, device_node_id: 'alat', updated_at: '2999-01-01T00:00:00Z' };
	assert.equal(advisedNow([updated]), updated);
	assert.equal(advisedNow([{ ...updated, device_node_id: null }]), undefined);
	assert.equal(advisedNow([{ ...copy(5), recommendations: [] }]), undefined);
});

test('masalah pH yang baru tidak memakai saran dari pengukuran lama', () => {
	for (const [ai, title] of [
		['belum', 'Minta saran untuk petak ini'],
		['gagal', 'Minta saran untuk petak ini'],
		['menunggu', 'Tunggu, AI sedang menyusun saran']
	] as const) {
		const turned = plot('B', land, [condition(4.6, 0, [], ai), ...healthy.conditions]);
		const task = taskOf(turned, SEASON, TODAY, none);
		assert.deepEqual([task?.rank, task?.fromAi, task?.title], [0, false, title]);
		assert.equal(advisedNow(turned.conditions), undefined);
	}
	const stillGood = plot('A', land, [condition(6, 0, [], 'belum'), ...healthy.conditions]);
	assert.equal(taskOf(stillGood, SEASON, TODAY, none)?.title, 'Rawat');
});

test('saran dolomit berhenti begitu pH sudah baik lagi', () => {
	for (const ai of ['belum', 'gagal', 'menunggu'] as const) {
		const healed = plot('B', land, [condition(6.3, 0, [], ai), ...acid.conditions]);
		assert.equal(advisedNow(healed.conditions), undefined);
		assert.equal(taskOf(healed, SEASON, TODAY, none), undefined);
	}
});

test('pengukuran lama: petak baik diukur lagi, petak asam tetap memakai sarannya', () => {
	assert.equal(taskOf(old, SEASON, TODAY, none)?.measure, true);
	const oldAcid = plot('B', land, [condition(4.9, 27, ['Tambahkan dolomit'])]);
	assert.equal(taskOf(oldAcid, SEASON, TODAY, none)?.title, 'Tambahkan dolomit');
	const task = taskOf(oldAcid, SEASON, TODAY, all);
	assert.deepEqual([task?.rank, task?.measure], [0, true]);
});

test('petak bermasalah yang sarannya sudah ditandai tetap punya keterangan', () => {
	assert.equal(
		waitingNote(acid, () => undefined),
		undefined
	);
	assert.equal(
		waitingNote(acid, (id) => (id === 'Cek daun' ? undefined : 'selesai')),
		undefined
	);
	assert.match(
		waitingNote(acid, () => 'selesai')!,
		/sudah dikerjakan/
	);
	assert.match(
		waitingNote(acid, () => 'tidak_relevan')!,
		/tidak cocok.*penyuluh/
	);
	assert.equal(
		waitingNote(healthy, () => 'selesai'),
		undefined
	);
	assert.equal(
		waitingNote({ ...acid, harvest_date: TODAY }, () => 'selesai'),
		undefined
	);
});

test('keadaan petak hanya dinilai dari pH dan umur catatannya', () => {
	const status = (ph: number, age: number) =>
		plotStatus(plot('x', land, [condition(ph, age)]), TODAY);
	assert.deepEqual([status(5.5, 0), status(7, 0)], ['baik', 'baik']);
	assert.deepEqual([status(5.4, 0), status(7.1, 0)], ['asam', 'basa']);
	assert.deepEqual([status(6, 3), status(6, 4), status(4, 30)], ['baik', 'lama', 'asam']);
	assert.deepEqual([plotStatus(empty, TODAY), plotStatus(harvested, TODAY)], ['kosong', 'panen']);
});

test('kalimat pembuka menyebut petak yang bermasalah', () => {
	const say = (list: Plot[], marked = none) => {
		const { lead, accent } = farmSentence(
			list.map((item) => ({
				plot: item,
				task: taskOf(item, SEASON, TODAY, marked),
				status: plotStatus(item, TODAY)
			}))
		);
		return `${lead} ${accent}`;
	};
	assert.equal(say([healthy, acid, old, empty]), 'Tanah B terlalu asam');
	const alkaline = plot('F', land, [condition(8, 1, ['Cek'])]);
	assert.equal(say([healthy, acid, alkaline]), 'Tanah B dan F terlalu asam atau basa');
	assert.equal(say([acid, { ...acid, name: 'G' }]), 'Tanah semua petak terlalu asam');
	// Tugas teratas ada di petak yang baik, jadi kalimatnya tentang petak itu.
	assert.equal(say([healthy, old, empty]), 'Keasaman tanah A baik');
	assert.equal(say([healthy, old, empty], all), 'C perlu diukur lagi');
	assert.equal(say([healthy, empty], all), 'D belum pernah diukur');
	assert.equal(say([healthy], all), 'Tidak ada yang mendesak hari ini');
	// Menandai saran tidak membuat tanahnya sembuh.
	assert.equal(say([healthy, acid, old, empty], all), 'Tanah B masih terlalu asam');
	assert.equal(say([empty, { ...empty, name: 'H' }]), 'Semua petak belum pernah diukur');
	assert.equal(say([harvested]), 'Semua petak sudah dipanen');
});

test('kata zona di pesan server ditampilkan sebagai petak', () => {
	assert.equal(inPlotWords('Zona ini sudah dipanen.'), 'Petak ini sudah dipanen.');
	assert.equal(
		inPlotWords('Titik harus di dalam batas zona.'),
		'Titik harus di dalam batas petak.'
	);
	assert.equal(inPlotWords('Zonasi sawah'), 'Zonasi sawah');
});
