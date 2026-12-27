/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trendWords } from './condition.ts';
import { termNotes } from './summary.ts';

test('istilah sulit di saran AI diberi arti, hanya bila dipakai', () => {
	assert.equal(termNotes('Tabur dolomit merata, lalu ukur pH lagi.'), '');
	assert.match(termNotes('Cocokkan dengan bagan warna daun.'), /^Bagan Warna Daun: kartu warna/);
	assert.match(termNotes('Cek skala BWD, nitrogen 38 ppm.'), /kartu warna.*miligram/);
});

test('arah angka tanah ditulis bersama angkanya', () => {
	const words = (...values: number[]) => trendWords(values.map((value) => ({ value })));
	assert.equal(words(5.6, 5.9, 4.9), 'Turun dari 5,6 menjadi 4,9');
	assert.equal(words(6, 6.3), 'Naik dari 6 menjadi 6,3');
	assert.equal(words(6, 6.001), 'Tetap 6, sama seperti pertama diukur');
	assert.equal(words(6), '');
});
