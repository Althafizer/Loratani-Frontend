/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { termNotes } from './summary.ts';

test('istilah sulit di saran AI diberi arti, hanya bila dipakai', () => {
	assert.equal(termNotes('Tabur dolomit merata, lalu ukur pH lagi.'), '');
	assert.match(termNotes('Cocokkan dengan bagan warna daun.'), /^Bagan Warna Daun: kartu warna/);
	assert.match(termNotes('Cek skala BWD, nitrogen 38 ppm.'), /kartu warna.*miligram/);
});
