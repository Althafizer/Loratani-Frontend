import { LEAF_COLORS, PHASES, SOIL_FIELDS, SYMPTOMS, UNMEASURED } from '#lib/condition.ts';
import { formatDate, isDate } from '#lib/date.ts';
import { contains, parsePoints, roundPoint } from '#lib/geo.ts';
import type { Point, Soil, Symptom } from '#lib/types.ts';
import { text } from './form.ts';

/** Menerima koma atau titik sebagai desimal. "1.200" ditolak karena bisa berarti 1,2 atau 1200. */
function parseNumber(value: string): number | null {
	return /^\d+([.,]\d+)?$/.test(value) && !/^\d+\.\d{3}$/.test(value)
		? Number(value.replace(',', '.'))
		: null;
}

export function readConditionForm(
	data: FormData,
	limits: { start: string; today: string; corners: Point[] }
) {
	const values = {
		input_date: text(data, 'input_date'),
		phase: text(data, 'phase'),
		leaf_color: text(data, 'leaf_color'),
		leaf_condition: data.getAll('leaf_condition').map(String),
		notes: text(data, 'notes').trim(),
		soil: Object.fromEntries(SOIL_FIELDS.map(({ key }) => [key, text(data, key).trim()])) as Record<
			keyof Soil,
			string
		>
	};
	const point = parsePoints(`[${text(data, 'point')}]`)?.at(0);
	const errors: Partial<
		Record<
			'input_date' | 'phase' | 'leaf_color' | 'leaf_condition' | 'point' | 'notes' | keyof Soil,
			string
		>
	> = {};

	if (!isDate(values.input_date)) errors.input_date = 'Isi tanggal yang benar.';
	else if (values.input_date > limits.today)
		errors.input_date = 'Tanggal tidak boleh setelah hari ini.';
	else if (values.input_date < limits.start)
		errors.input_date = `Tanggal tidak boleh sebelum tanam (${formatDate(limits.start)}).`;

	if (!Object.hasOwn(PHASES, values.phase)) errors.phase = 'Pilih fase pertumbuhan.';
	if (!LEAF_COLORS.some(({ hex }) => hex === values.leaf_color))
		errors.leaf_color = 'Pilih warna daun.';

	const symptoms = [...new Set(values.leaf_condition)];
	if (symptoms.length === 0 || !symptoms.every((symptom) => Object.hasOwn(SYMPTOMS, symptom)))
		errors.leaf_condition = 'Pilih gejala, atau "Tidak ada gejala".';
	else if (symptoms.length > 1 && symptoms.includes('tidak_ada_gejala' satisfies Symptom))
		errors.leaf_condition = '"Tidak ada gejala" tidak bisa digabung dengan gejala lain.';

	const soil = {} as Soil;
	for (const { key, min, max, optional } of SOIL_FIELDS) {
		const number = optional && !values.soil[key] ? UNMEASURED : parseNumber(values.soil[key]);
		if (number === null) errors[key] = 'Isi angka tanpa titik ribuan, contoh: 6,3 atau 1200.';
		else if (number < min || number > max) errors[key] = `Harus antara ${min} dan ${max}.`;
		else soil[key] = number;
	}

	const coordinate = point && roundPoint(point);
	if (!coordinate || !contains(limits.corners, coordinate))
		errors.point = 'Titik pengukuran harus di dalam batas zona.';
	if ([...values.notes].length > 1000) errors.notes = 'Catatan maksimal 1000 huruf.';

	return {
		values,
		errors,
		body: Object.keys(errors).length === 0 &&
			coordinate && {
				input_date: values.input_date,
				phase: values.phase,
				leaf_color: values.leaf_color,
				leaf_condition: symptoms,
				notes: values.notes,
				...soil,
				coordinate: { lng: coordinate[0], lat: coordinate[1] }
			}
	};
}
