import { isDate } from '#lib/date.ts';
import { text } from './form.ts';

const isUsableDate = (value: string) =>
	isDate(value) && value >= '2000-01-01' && value <= '2100-12-31';

export function readPeriodForm(data: FormData) {
	const values = {
		name: text(data, 'name').trim(),
		start_date: text(data, 'start_date'),
		end_date: text(data, 'end_date')
	};
	const errors: Partial<Record<keyof typeof values, string>> = {};

	if (!values.name) errors.name = 'Nama musim wajib diisi.';
	else if ([...values.name].length > 100) errors.name = 'Nama musim maksimal 100 huruf.';
	if (!isUsableDate(values.start_date)) errors.start_date = 'Isi tanggal tanam yang benar.';
	if (!isUsableDate(values.end_date)) errors.end_date = 'Isi perkiraan panen yang benar.';
	else if (!errors.start_date && values.end_date <= values.start_date)
		errors.end_date = 'Perkiraan panen harus setelah tanggal tanam.';

	return { values, errors, valid: Object.keys(errors).length === 0 };
}
