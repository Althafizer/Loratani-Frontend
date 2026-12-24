import { fail, redirect } from '@sveltejs/kit';
import { api, ApiError } from '#lib/server/api.ts';
import { text } from '#lib/server/form.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { saveSession, type LoginResult, type Session } from '#lib/server/session.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const email = text(data, 'email').trim();
		const password = text(data, 'password');

		if (!email || !password) {
			return fail(400, { email, problem: 'Isi email dan kata sandi dulu.' });
		}

		let session: Session | null;
		try {
			session = saveSession(
				cookies,
				await api<LoginResult>('/auth/login', {
					method: 'POST',
					body: { identifier: email, password }
				})
			);
		} catch (err) {
			if (!(err instanceof ApiError) || err.status !== 401) {
				return fail(503, { email, problem: serverProblem(err) });
			}
			// Backend memakai kode yang sama untuk semua 401; hanya pesannya yang berbeda.
			if (/inactive|banned/.test(err.message)) {
				return fail(403, { email, problem: 'Akun ini tidak aktif. Hubungi tim Loratani.' });
			}
			return fail(401, { email, wrong: true });
		}
		redirect(303, session && session.role !== 'user' ? '/admin' : '/');
	}
} satisfies Actions;
