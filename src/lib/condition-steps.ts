import { LEAF_COLORS, PHASES, SOIL_FIELDS } from './condition.ts';
import { formatDate, isDate } from './date.ts';
import { contains } from './geo.ts';
import type { Point, Soil } from './types.ts';

/** Isian formulir kondisi, persis seperti yang diketik. */
export interface ConditionFields {
	input_date: string;
	phase: string;
	leaf_color: string;
	leaf_condition: string[];
	soil: Record<keyof Soil, string>;
	point: Point;
	notes: string;
}

export type StepErrors = Partial<Record<string, string>>;

export interface Limits {
	/** Tanggal tanam. */
	start: string;
	today: string;
	/** Batas petak. */
	corners: Point[];
}

/** Langkah formulir beserta isiannya. Yang terakhir juga memeriksa ulang semuanya. */
export const STEPS: { label: string; title: string; fields: string[] }[] = [
	{ label: 'Tanggal', title: 'Kapan tanahnya diukur?', fields: ['input_date'] },
	{ label: 'Fase padi', title: 'Padinya sudah sampai mana?', fields: ['phase'] },
	{ label: 'Warna daun', title: 'Daunnya paling mirip warna mana?', fields: ['leaf_color'] },
	{ label: 'Gejala daun', title: 'Ada gejala di daunnya?', fields: ['leaf_condition'] },
	{
		label: 'Angka tanah',
		title: 'Berapa angka di alat ukur?',
		fields: SOIL_FIELDS.map(({ key }) => key)
	},
	{ label: 'Tempat ukur', title: 'Di mana tanahnya diukur?', fields: ['point'] },
	{ label: 'Catatan', title: 'Catatan', fields: ['notes'] }
];

export const LAST_STEP = STEPS.length - 1;

/** Yang masih ditanyakan bila tanggal, angka tanah, dan tempat ukurnya sudah pasti dari alat. */
export const DEVICE_STEPS = STEPS.flatMap(({ fields }, i) =>
	fields.some((name) => ['input_date', 'ph', 'point'].includes(name)) ? [] : [i]
);

/** Langkah pertama yang isiannya ditolak; tanpa nama yang dikenal, langkah terakhir. */
export function stepOf(errors: StepErrors): number {
	const step = STEPS.findIndex(({ fields }) => fields.some((name) => errors[name]));
	return step < 0 ? LAST_STEP : step;
}

/**
 * Pemeriksaan satu langkah sebelum lanjut, supaya salah ketik ketahuan di tempatnya. Aturannya sama
 * dengan `server/condition-form.ts`, yang tetap memeriksa ulang semuanya.
 */
export function checkStep(step: number, fields: ConditionFields, limits: Limits): StepErrors {
	const errors: StepErrors = {};
	for (const name of STEPS[step].fields) {
		const soil = SOIL_FIELDS.find(({ key }) => key === name);
		if (soil) {
			const typed = fields.soil[soil.key].trim();
			if (soil.optional && !typed) continue;
			const value = Number(typed.replace(',', '.'));
			// "1.200" ditolak karena bisa berarti 1,2 atau 1200.
			if (!/^\d+([.,]\d+)?$/.test(typed) || /^\d+\.\d{3}$/.test(typed))
				errors[name] = typed
					? 'Tulis angkanya saja, contoh: 6,3 atau 1200.'
					: 'Isi angka ini dulu.';
			else if (value < soil.min || value > soil.max)
				errors[name] = `Harus antara ${soil.min} dan ${soil.max}. Periksa lagi angkanya.`;
		} else if (name === 'input_date') {
			if (!isDate(fields.input_date)) errors[name] = 'Isi tanggalnya dulu.';
			else if (fields.input_date > limits.today)
				errors[name] = 'Tanggal tidak boleh setelah hari ini.';
			else if (fields.input_date < limits.start)
				errors[name] = `Tanggal tidak boleh sebelum tanam (${formatDate(limits.start)}).`;
		} else if (name === 'phase' && !Object.hasOwn(PHASES, fields.phase))
			errors[name] = 'Pilih salah satu dulu.';
		else if (name === 'leaf_color' && !LEAF_COLORS.some(({ hex }) => hex === fields.leaf_color))
			errors[name] = 'Pilih salah satu warna dulu.';
		else if (name === 'leaf_condition' && fields.leaf_condition.length === 0)
			errors[name] = 'Pilih dulu. Bila daunnya sehat, pilih "Tidak ada gejala".';
		else if (name === 'point' && !contains(limits.corners, fields.point))
			errors[name] = 'Titiknya harus di dalam petak. Ketuk peta di dalam garis kuning.';
	}
	return errors;
}

/** Langkah pertama yang belum benar, atau -1 bila semuanya sudah siap dikirim. */
export const firstBadStep = (fields: ConditionFields, limits: Limits): number =>
	STEPS.findIndex((_, step) => Object.keys(checkStep(step, fields, limits)).length > 0);
