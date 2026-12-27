import { ageLabel, CAUTION, formatNumber, isMeasured, PH_IDEAL, SOIL_FIELDS } from './condition.ts';
import { daysBetween, formatDate } from './date.ts';
import { advisedNow, plotSentence, plotStatus, type Plot } from './plot.ts';
import { toSpeech } from './speech.ts';
import type { Period, Recommendation } from './types.ts';

interface Summary {
	plot: Plot;
	season: Period;
	today: string;
	/** Saran yang belum ditandai petani. */
	advice: Recommendation[];
	/** Yang ditunggu bila semua saran sudah ditandai. */
	note?: string;
	/** Kalimat dari `kalimatHujan`. Kosong bila prakiraannya belum atau tidak didapat. */
	rain?: string;
}

const RANGE = `${formatNumber(PH_IDEAL.min)} sampai ${formatNumber(PH_IDEAL.max)}`;
const ORDER = ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima'];

/** Kalimat berakhir satu titik, walau tulisan aslinya sudah punya tanda baca. */
const sentence = (text: string) => `${text.trim().replace(/[.:;,]+$/, '')}.`;

const LEAF_CHART = 'Bagan Warna Daun: kartu warna untuk mencocokkan daun padi.';
const PPM = '1 ppm berarti 1 miligram dalam 1 kilogram tanah.';

/** Arti angka hara, untuk halaman yang menampilkannya. */
export const NUTRIENT_NOTE = `Nitrogen, fosfor, dan kalium adalah zat makanan padi. ${PPM} Hanya perkiraan, jangan dipakai menentukan takaran pupuk.`;

/** Arti istilah sulit yang dipakai AI di sebuah saran. Kosong bila tidak ada. */
export const termNotes = (text: string): string =>
	[/bagan warna daun|\bBWD\b/i.test(text) && LEAF_CHART, /\bppm\b/i.test(text) && PPM]
		.filter(Boolean)
		.join(' ');

/** Ringkasan satu petak dan sarannya, untuk dibacakan. */
export function plotSpeech({ plot, today, advice, note, rain }: Summary): string {
	const latest = plot.conditions.at(0);
	const lines = [sentence(plotSentence(plot.name, plotStatus(plot, today)).join(' '))];
	if (latest) {
		const age = ageLabel(latest.input_date, today).toLowerCase();
		lines.push(
			`Keasaman atau pH tanah ${formatNumber(latest.ph)}, diukur ${age}.`,
			`Yang baik untuk padi ${RANGE}.`
		);
	}
	if (!plot.harvest_date && advice.length > 0) {
		lines.push(
			advice.length > 1
				? `Ada ${advice.length} saran dari kecerdasan buatan, dan bisa keliru.`
				: 'Ada satu saran dari kecerdasan buatan, dan bisa keliru.'
		);
		advice.forEach(({ title, description }, i) => {
			lines.push(sentence(advice.length > 1 ? `${ORDER[i] ?? 'Berikutnya'}, ${title}` : title));
			lines.push(
				...description
					.split('\n')
					.filter((line) => line.trim())
					.map(sentence)
			);
		});
		lines.push(CAUTION);
	}
	if (note) lines.push(note);
	if (rain) lines.push(rain);
	return toSpeech(lines.join('\n'));
}

/** Ringkasan satu petak untuk dikirim lewat WhatsApp. Tanpa akun, wilayah, atau koordinat. */
export function plotMessage({ plot, season, today, advice, note, rain }: Summary): string {
	const latest = plot.conditions.at(0);
	const until = plot.harvest_date ?? today;
	const lines = [`*${plotSentence(plot.name, plotStatus(plot, today)).join(' ')}*`];
	if (latest) {
		lines.push(
			`Diukur ${formatDate(latest.input_date)}`,
			'',
			`pH (keasaman tanah): ${formatNumber(latest.ph)}. Yang baik ${RANGE}.`
		);
		const measured = SOIL_FIELDS.filter(({ key }) => key !== 'ph' && isMeasured(key, latest));
		for (const { key, label, unit } of measured.filter((field) => field.unit !== 'ppm'))
			lines.push(`${label}: ${formatNumber(latest[key])}${unit}`);
		const nutrients = measured.filter(({ unit }) => unit === 'ppm');
		if (nutrients.length > 0)
			lines.push(
				`Perkiraan hara: ${nutrients.map(({ key, label }) => `${label.toLowerCase()} ${formatNumber(latest[key])}`).join(', ')} ppm. Jangan dipakai menentukan takaran pupuk.`
			);
	}
	const days = daysBetween(season.start_date, until);
	if (days >= 0) lines.push('', `Umur padi: ${days} hari setelah tanam`);
	if (plot.harvest_date) lines.push(`Dipanen ${formatDate(plot.harvest_date)}`);
	else if (advice.length > 0) {
		const advised = advisedNow(plot.conditions);
		const source =
			advised && advised !== latest ? ` dari pengukuran ${formatDate(advised.input_date)}` : '';
		lines.push('', `*Saran AI${source}, bisa keliru*`);
		advice.forEach(({ title, description }, i) => {
			lines.push(`${i + 1}. ${title.trim()}`, description.trim());
		});
		lines.push('', CAUTION);
	}
	if (note) lines.push('', note);
	if (rain) lines.push('', rain);
	lines.push('', `Dari aplikasi Loratani, ${formatDate(today)}`);
	return lines.join('\n');
}
