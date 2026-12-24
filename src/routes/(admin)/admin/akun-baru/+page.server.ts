import { fail } from '@sveltejs/kit';
import { isBirthday } from '#lib/date.ts';
import { getUsers, temporaryPassword } from '#lib/server/admin.ts';
import { api, ApiError } from '#lib/server/api.ts';
import { isEmail, text } from '#lib/server/form.ts';
import { serverProblem } from '#lib/server/messages.ts';
import type { Actions } from './$types';

export const actions = {
	default: async (event) => {
		// Memastikan pemanggilnya benar admin atau moderator menurut backend.
		await getUsers(event);

		const data = await event.request.formData();
		const values = {
			full_name: text(data, 'full_name').trim(),
			email: text(data, 'email').trim().toLowerCase(),
			birthday: text(data, 'birthday')
		};
		const errors: Partial<Record<keyof typeof values, string>> = {};
		if (!values.full_name) errors.full_name = 'Nama wajib diisi.';
		else if ([...values.full_name].length > 100) errors.full_name = 'Nama maksimal 100 huruf.';
		if (!isEmail(values.email)) errors.email = 'Tulis email yang benar, contoh: nama@gmail.com.';
		if (!isBirthday(values.birthday)) errors.birthday = 'Isi tanggal lahir yang benar.';
		if (Object.keys(errors).length > 0) return fail(400, { values, errors });

		// Akun dibuat lewat pendaftaran biasa agar nama tersimpan utuh dan kata sandinya acak.
		const password = temporaryPassword();
		try {
			await api('/auth/register', {
				method: 'POST',
				body: {
					...values,
					gender: 'prefer_not_to_say',
					address: null,
					password,
					verify_password: password
				}
			});
		} catch (err) {
			if (err instanceof ApiError && err.code === 'EMAIL_ALREADY_EXISTS') {
				const taken: typeof errors = { email: 'Email ini sudah terdaftar.' };
				return fail(400, { values, errors: taken });
			}
			return fail(503, { values, problem: serverProblem(err) });
		}
		return { created: { name: values.full_name, email: values.email, password } };
	}
} satisfies Actions;
