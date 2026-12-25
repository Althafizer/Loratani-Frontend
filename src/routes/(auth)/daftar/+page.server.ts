import { fail, redirect } from '@sveltejs/kit';
import { api, ApiError } from '#lib/server/api.ts';
import { text } from '#lib/server/form.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { readProfileForm } from '#lib/server/profile-form.ts';
import { saveSession, type LoginResult } from '#lib/server/session.ts';
import type { Actions } from './$types';

type Errors = Partial<
	Record<
		'full_name' | 'email' | 'gender' | 'birthday' | 'address' | 'password' | 'verify_password',
		string
	>
>;

export const actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const form = readProfileForm(data);
		const values = form.values;
		const password = text(data, 'password');
		const verify_password = text(data, 'verify_password');

		const errors: Errors = form.errors;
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
