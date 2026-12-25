import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/server/api.ts';
import { text } from '#lib/server/form.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { readProfileForm } from '#lib/server/profile-form.ts';
import { getProfile, updateProfile } from '#lib/server/session.ts';
import type { Profile } from '#lib/types.ts';
import type { Actions } from './$types';

export const actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const form = readProfileForm(data);
		const values = { ...form.values, phone_number: text(data, 'phone_number').trim() };
		const errors: Partial<Record<keyof typeof values, string>> = form.errors;
		if (values.phone_number && !/^\+?\d[\d -]{7,18}$/.test(values.phone_number)) {
			errors.phone_number = 'Tulis nomor yang benar, contoh: 0812 3456 7890.';
		}
		if (Object.keys(errors).length > 0) return fail(400, { values, errors });

		let before: Profile;
		try {
			before = await getProfile(event);
		} catch (err) {
			return fail(503, { values, problem: serverProblem(err) });
		}

		let saved: Profile;
		try {
			// Isian yang dikosongkan dikirim sebagai teks kosong; `null` berarti "jangan diubah".
			saved = await updateProfile(event, values);
		} catch (err) {
			const problem = serverProblem(err);
			// Backend menjawab 500 tanpa kode khusus bila email sudah dipakai.
			if (err instanceof ApiError && err.status === 500 && values.email !== before.email) {
				const taken: typeof errors = {
					email: 'Belum bisa disimpan. Email ini mungkin sudah dipakai akun lain.'
				};
				return fail(400, { values, errors: taken });
			}
			return fail(503, { values, problem });
		}
		// Akun tanpa data profil di backend: hanya nama dan email yang tersimpan.
		if (!saved.updated_at) {
			return fail(503, {
				values,
				problem: 'Nama dan email tersimpan, tetapi data lainnya belum bisa disimpan untuk akun ini.'
			});
		}
		redirect(303, '/akun');
	}
} satisfies Actions;
