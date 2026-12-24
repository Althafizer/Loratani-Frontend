import { isBirthday } from '#lib/date.ts';
import { GENDERS } from '#lib/user.ts';
import { isEmail, text } from './form.ts';

/** Data diri yang diisi saat mendaftar dan saat mengubah profil. */
export function readProfileForm(data: FormData) {
	const values = {
		full_name: text(data, 'full_name').trim(),
		email: text(data, 'email').trim().toLowerCase(),
		gender: text(data, 'gender'),
		birthday: text(data, 'birthday'),
		address: text(data, 'address').trim()
	};
	const errors: Partial<Record<keyof typeof values, string>> = {};

	// Backend tidak memeriksa panjang dan format, jadi diperiksa di sini.
	if (!values.full_name) errors.full_name = 'Nama wajib diisi.';
	else if ([...values.full_name].length > 100) errors.full_name = 'Nama maksimal 100 huruf.';
	if (!isEmail(values.email)) errors.email = 'Tulis email yang benar, contoh: nama@gmail.com.';
	if (!Object.hasOwn(GENDERS, values.gender)) errors.gender = 'Pilih salah satu.';
	if (!isBirthday(values.birthday)) errors.birthday = 'Isi tanggal lahir yang benar.';
	if ([...values.address].length > 255) errors.address = 'Alamat maksimal 255 huruf.';

	return { values, errors };
}
