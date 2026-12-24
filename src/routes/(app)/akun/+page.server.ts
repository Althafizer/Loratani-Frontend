import { redirect } from '@sveltejs/kit';
import { logout } from '#lib/server/session.ts';
import type { Actions } from './$types';

export const actions = {
	keluar: async (event) => {
		await logout(event);
		redirect(303, '/masuk');
	}
} satisfies Actions;
