import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { ApiError } from '#lib/server/api.ts';
import { loadSession } from '#lib/server/session.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const area = event.route.id?.split('/')[1];
	event.locals.session = null;

	const needsLogin = area === '(app)' || area === '(admin)';

	if (needsLogin || area === '(auth)') {
		try {
			event.locals.session = await loadSession(event.cookies);
		} catch (err) {
			if (!(err instanceof ApiError)) throw err;
			// Halaman masuk tetap bisa dibuka saat backend mati.
			if (needsLogin) error(503, 'Server Loratani sedang tidak bisa dihubungi.');
		}
		if (needsLogin && !event.locals.session) redirect(303, '/masuk');
		// Hanya menyembunyikan halaman; backend tetap memeriksa hak akses di setiap panggilan.
		if (area === '(admin)' && event.locals.session?.role === 'user') {
			error(404, 'Halaman tidak ditemukan.');
		}
		if (area === '(auth)' && event.locals.session) redirect(303, '/');
	}

	return resolve(event);
};
