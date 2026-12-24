import { fail, redirect } from '@sveltejs/kit';
import { isBirthday } from '#lib/date.ts';
import { api, ApiError } from '#lib/server/api.ts';
import { isEmail, text } from '#lib/server/form.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { saveSession, type LoginResult } from '#lib/server/session.ts';
import type { Actions } from './$types';

type Errors = Partial<
	Record<
		'full_name' | 'email' | 'gender' | 'birthday' | 'address' | 'password' | 'verify_password',
		string
	>
>;

const GENDERS = ['male', 'female', 'prefer_not_to_say'];

export const actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const values = {
			full_name: text(data, 'full_name').trim(),
			email: text(data, 'email').trim().toLowerCase(),
			gender: text(data, 'gender'),
			birthday: text(data, 'birthday'),
			address: text(data, 'address').trim()
		};
		const password = text(data, 'password');
		const verify_password = text(data, 'verify_password');

		// Backend tidak memeriksa panjang dan format, jadi diperiksa di sini.
		const errors: Errors = {};
		if (!values.full_name) errors.full_name = 'Nama wajib diisi.';
		else if ([...values.full_name].length > 100) errors.full_name = 'Nama maksimal 100 huruf.';
		if (!isEmail(values.email)) errors.email = 'Tulis email yang benar, contoh: nama@gmail.com.';
		if (!GENDERS.includes(values.gender)) errors.gender = 'Pilih salah satu.';
		if (!isBirthday(values.birthday)) errors.birthday = 'Isi tanggal lahir yang benar.';
		if ([...values.address].length > 255) errors.address = 'Alamat maksimal 255 huruf.';
		if ([...password].length < 8) errors.password = 'Kata sandi minimal 8 karakter.';
		if (password !== verify_password) errors.verify_password = 'Kata sandi tidak sama.';
		if (Object.keys(errors).length > 0) return fail(400, { values, errors });

		try {
			await api('/auth/register', {
				method: 'POST',
				body: { ...values, address: values.address || null, password, verify_password }
			});
		} catch (err) {
			if (err instanceof ApiError && err.code === 'EMAIL_ALREADY_EXISTS') {
				const taken: Errors = { email: 'Email ini sudah terdaftar. Coba masuk.' };
				return fail(400, { values, errors: taken });
			}
			return fail(503, { values, problem: serverProblem(err) });
		}

		try {
			saveSession(
				cookies,
				await api<LoginResult>('/auth/login', {
					method: 'POST',
					body: { identifier: values.email, password }
				})
			);
		} catch (err) {
			// Akun sudah jadi; pengguna tinggal masuk sendiri.
			serverProblem(err);
			redirect(303, '/masuk');
		}
		redirect(303, '/');
	}
} satisfies Actions;
