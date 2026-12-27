/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	deviceOf,
	devicesSummary,
	sinceLabel,
	typedSoil,
	urgentProblem,
	type DeviceState,
	type Guides
} from './device.ts';
import guides from './server/masalah.json' with { type: 'json' };

const NOW = Date.parse('2026-12-27T08:00:00Z');
const node = { id: 'a', name: 'Node 1', description: null, simulator_id: 1 };
type Raw = DeviceState['nodes'][number];

function read(change: Partial<Raw> = {}, master: Partial<DeviceState['master']> = {}) {
	const ts = NOW / 1000 - 60;
	const raw = { ph: 4.9, lembap: 61.2, suhu: 28, n: 38, p: 0, k: 1200, masalah: [], diam: false };
	const state: DeviceState = {
		simulasi: true,
		nodes: [{ id: 1, ts, ...raw, ...change }],
		master: { masalah: [], ts, ...master }
	};
	return deviceOf(node, state, guides as Guides, NOW);
}
const codes = (device: ReturnType<typeof read>) => device.problems.map(({ code }) => code);

test('alat sehat bisa dicatat dan angkanya siap diketik', () => {
	const device = read();
	assert.equal(device.name, 'Alat 1');
	assert.equal(device.usable, true);
	assert.deepEqual([device.battery, device.signal, codes(device)], ['cukup', 'bagus', []]);
	// "1.200" ditolak formulir, dan 0 selain pH berarti tidak diukur.
	assert.deepEqual(typedSoil(device.soil!), {
		ph: '4,9',
		humidity: '61,2',
		temperature: '28',
		nitrogen: '38',
		fosfor: '',
		kalium: '1200'
	});
});

test('angka dari sensor yang bermasalah atau alat yang diam tidak bisa dicatat', () => {
	assert.equal(read({ masalah: ['SENSOR_LEPAS'] }).usable, false);
	assert.equal(read({ ph: null, masalah: ['SENSOR_DIAM'] }).soil, null);
	for (const change of [{ diam: true }, { ts: null }, { ts: NOW / 1000 - 3700 }]) {
		const device = read(change);
		assert.deepEqual([device.silent, device.usable, codes(device)], [true, false, ['NODE_DIAM']]);
	}
	// Alat yang berhemat baterai mengirim sejam sekali, jadi belum dianggap diam.
	const saving = read({ ts: NOW / 1000 - 3700, masalah: ['BATERAI_LEMAH'] });
	assert.deepEqual([saving.silent, saving.usable, saving.battery], [false, true, 'lemah']);
});

test('masalah kotak penerima ikut disebut, yang paling mendesak lebih dulu', () => {
	const device = read({ masalah: ['SINYAL_LEMAH', 'NODE_NYALA_ULANG'] }, { ts: NOW / 1000 - 400 });
	assert.deepEqual(codes(device), ['MASTER_DIAM', 'SINYAL_LEMAH', 'NODE_NYALA_ULANG']);
	assert.equal(urgentProblem(read({ masalah: ['NODE_NYALA_ULANG'] })), undefined);
	assert.equal(urgentProblem(read({ masalah: ['KODE_BARU'] }))?.title, 'Alat perlu diperiksa');
});

test('layanan alat yang mati tidak dibaca sebagai alat yang rusak', () => {
	const device = deviceOf(node, null, guides as Guides, NOW);
	assert.deepEqual([device.unknown, device.silent, device.usable], [true, false, false]);
	assert.equal(deviceOf({ ...node, simulator_id: 9 }, null, guides as Guides, NOW).unknown, true);
});

test('keadaan semua alat dalam satu kalimat', () => {
	const weak = read({ masalah: ['BATERAI_LEMAH'] });
	const unknown = deviceOf(node, null, guides as Guides, NOW);
	const texts = (...lists: Parameters<typeof devicesSummary>[0]) => devicesSummary(lists).text;
	assert.equal(texts([read()], []), 'Alat 1 mengirim angka');
	assert.equal(texts([read()], [read()]), 'Semua alat mengirim angka');
	assert.equal(texts([read()], [weak]), 'Alat 1: baterai alat hampir habis');
	assert.equal(texts([weak], [weak]), '2 alat perlu diperiksa');
	// Daftar yang gagal dibaca tidak boleh terbaca sebagai alat yang sehat atau tidak ada.
	for (const lists of [[null], [[read()], null], [[unknown]]]) {
		assert.equal(devicesSummary(lists).text, 'Keadaan alat belum bisa dibaca');
	}
	assert.equal(texts([], []), 'Belum ada alat yang terpasang');
});

test('waktu kirim terakhir', () => {
	const labels = [1, 5, 59, 60, 1439, 2880].map((m) => sinceLabel(NOW - m * 60_000, NOW));
	assert.deepEqual(labels, [
		'baru saja',
		'5 menit lalu',
		'59 menit lalu',
		'1 jam lalu',
		'23 jam lalu',
		'2 hari lalu'
	]);
});
