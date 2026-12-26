/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { box } from './iso.ts';
import { numberWords, sentencesOf, toSpeech } from './speech.ts';
import { plotMessage, plotSpeech } from './summary.ts';
import { condition, plot, SEASON, TODAY } from './test-data.ts';

test('bilangan ditulis seperti diucapkan', () => {
	const cases: [number, string][] = [
		[0, 'nol'],
		[10, 'sepuluh'],
		[11, 'sebelas'],
		[19, 'sembilan belas'],
		[28, 'dua puluh delapan'],
		[100, 'seratus'],
		[111, 'seratus sebelas'],
		[1000, 'seribu'],
		[7831, 'tujuh ribu delapan ratus tiga puluh satu'],
		[11_000, 'sebelas ribu'],
		[1_000_000, 'satu juta']
	];
	for (const [n, words] of cases) assert.equal(numberWords(n), words);
});

test('angka, rentang, dan satuan di dalam kalimat dibaca benar', () => {
	assert.equal(toSpeech('pH tanah 4,9.'), 'pe ha tanah empat koma sembilan.');
	assert.equal(toSpeech('pH 4.9'), 'pe ha empat koma sembilan');
	assert.equal(toSpeech('6,25'), 'enam koma dua lima');
	assert.equal(toSpeech('5,05'), 'lima koma nol lima');
	assert.equal(toSpeech('7.831 m'), 'tujuh ribu delapan ratus tiga puluh satu m');
	assert.equal(toSpeech('setelah 1–2 minggu'), 'setelah satu sampai dua minggu');
	assert.equal(
		toSpeech('61,8 % dan 28,5 °C'),
		'enam puluh satu koma delapan persen dan dua puluh delapan koma lima derajat Celsius'
	);
	assert.equal(toSpeech('Suhu -2'), 'Suhu -dua');
	assert.equal(toSpeech('NPK 15-15-15'), 'en pe ka lima belas, lima belas, lima belas');
	assert.equal(toSpeech('26-12-2026'), 'dua puluh enam, dua belas, dua ribu dua puluh enam');
	assert.equal(toSpeech('25kg, 3x sehari'), 'dua puluh lima kilogram, tiga kali sehari');
	assert.equal(toSpeech('0.125'), 'nol koma satu dua lima');
	assert.equal(toSpeech('Rp50.000.'), 'lima puluh ribu rupiah.');
	assert.equal(
		toSpeech('**Tambah** NPK 50 kg/ha'),
		' Tambah  en pe ka lima puluh kilogram per hektare'
	);
	assert.deepEqual(sentencesOf('Satu. Dua!\nTiga\n\n'), ['Satu.', 'Dua!', 'Tiga']);
});

const land = box(0, 0, 80, 80);
const acid = plot('Zona B', land, [condition(4.9, 1, ['Tambahkan dolomit', 'Cek daun'])]);
const about = (item: typeof acid, marked: string[] = []) => ({
	plot: item,
	season: SEASON,
	today: TODAY,
	advice: (item.conditions.at(0)?.recommendations ?? []).filter(({ id }) => !marked.includes(id))
});

test('ringkasan petak dibacakan dengan keadaan, pH, lalu saran', () => {
	const lines = plotSpeech(about(acid)).split('\n');
	assert.deepEqual(lines.slice(0, 5), [
		'Tanah Zona B terlalu asam.',
		'Keasaman atau pe ha tanah empat koma sembilan, diukur kemarin.',
		'Yang baik untuk padi lima koma lima sampai tujuh.',
		'Ada dua saran dari kecerdasan buatan, dan bisa keliru.',
		'Pertama, Tambahkan dolomit.'
	]);
	assert.ok(lines.includes('Ukur lagi setelah satu sampai dua minggu.'));
	assert.ok(lines.at(-1)!.includes('penyuluh'));
	assert.doesNotMatch(lines.join(' '), /\d|\.\./);

	const single = plotSpeech(about(acid, ['Tambahkan dolomit']));
	assert.match(single, /Ada satu saran.*\nCek daun\./);
	assert.equal(plotSpeech(about(plot('D', land))), 'D belum pernah diukur.');
});

test('pesan WhatsApp lengkap tanpa koordinat dan tanpa saran untuk petak yang sudah dipanen', () => {
	const text = plotMessage(about(acid));
	for (const part of [
		'*Tanah Zona B terlalu asam*',
		'Diukur 25 Des 2026',
		'4,9',
		'61,8%',
		'28 hari setelah tanam',
		'1. Tambahkan dolomit',
		'2. Cek daun',
		'bisa keliru',
		'26 Des 2026'
	]) {
		assert.ok(text.includes(part), part);
	}
	assert.doesNotMatch(text, /107[.,]75|6[.,]35|@/);
	const harvested = plot('E', land, acid.conditions, { harvest_date: '2026-12-20' });
	assert.doesNotMatch(plotMessage(about(harvested)), /Saran AI/);
	assert.doesNotMatch(plotSpeech(about(harvested)), /saran/);
	assert.doesNotMatch(plotMessage(about(plot('D', land))), /pH|undefined/);
	const rain = 'Menurut BMKG, besok kemungkinan hujan ringan siang.';
	const note = 'Tunggu dulu, lalu ukur lagi.';
	for (const write of [plotMessage, plotSpeech]) {
		const extra = write({ ...about(acid), advice: [], note, rain });
		assert.ok(extra.includes(note) && extra.includes('besok kemungkinan hujan ringan siang'));
	}
	// Saran dari pengukuran sebelumnya menyebut tanggal asalnya.
	const kept = plot('A', land, [condition(6, 0), condition(6.3, 2, ['Rawat'])]);
	const advice = kept.conditions[1].recommendations;
	assert.match(plotMessage({ ...about(kept), advice }), /Saran AI dari pengukuran 24 Des 2026/);
});
