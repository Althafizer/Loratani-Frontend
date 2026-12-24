import { error, fail, redirect } from '@sveltejs/kit';
import { adminProblem, getUser, isRole, permissions, userPath } from '#lib/server/admin.ts';
import { ApiError } from '#lib/server/api.ts';
import { isEmail, text } from '#lib/server/form.ts';
import { userApi } from '#lib/server/session.ts';
import { STATUSES } from '#lib/user.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = await getUser(event, event.params.id);
	return { user, can: permissions(event, user) };
};

/** Akun yang dituju, setelah dipastikan pemanggil boleh mengatur aksesnya. */
async function manageable(event: RequestEvent) {
	const user = await getUser(event, event.params.id);
	if (!permissions(event, user).access) error(403, 'Anda tidak punya hak untuk ini.');
	return user;
}

export const actions = {
	simpan: async (event) => {
		const data = await event.request.formData();
		const user = await getUser(event, event.params.id);
		const can = permissions(event, user);
		if (!can.edit) error(403, 'Anda tidak punya hak untuk ini.');

		const values = {
			full_name: text(data, 'full_name').trim(),
			email: text(data, 'email').trim().toLowerCase(),
			role: can.role ? text(data, 'role') : user.role,
			status: can.access ? text(data, 'status') : user.status
		};
		const errors: Partial<Record<keyof typeof values, string>> = {};
		if (!values.full_name) errors.full_name = 'Nama wajib diisi.';
		else if ([...values.full_name].length > 100) errors.full_name = 'Nama maksimal 100 huruf.';
		if (!isEmail(values.email)) errors.email = 'Tulis email yang benar, contoh: nama@gmail.com.';
		if (!isRole(values.role)) errors.role = 'Pilih peran.';
		if (!Object.hasOwn(STATUSES, values.status)) errors.status = 'Pilih status.';
		if (Object.keys(errors).length > 0) return fail(400, { values, errors });

		try {
			await userApi(event, userPath(user.id), { method: 'PATCH', body: values });
		} catch (err) {
			if (err instanceof ApiError && err.status === 400) {
				const taken: typeof errors = { email: 'Email ini sudah dipakai akun lain.' };
				return fail(400, { values, errors: taken });
			}
			return fail(503, { values, problem: adminProblem(err) });
		}
		redirect(303, '/admin');
	},
	reset: async (event) => {
		const user = await manageable(event);
		try {
			await userApi(event, `${userPath(user.id)}/reset-password`, { method: 'POST' });
		} catch (err) {
			return fail(503, { problem: adminProblem(err) });
		}
		return { reset: true };
	},
	hapus: async (event) => {
		const user = await manageable(event);
		try {
			await userApi(event, userPath(user.id), { method: 'DELETE' });
		} catch (err) {
			return fail(503, { problem: adminProblem(err) });
		}
		redirect(303, '/admin');
	}
} satisfies Actions;
