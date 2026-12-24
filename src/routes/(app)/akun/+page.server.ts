import { error, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/server/api.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { getProfile, logout } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	try {
		return { profile: await getProfile(event) };
	} catch (err) {
		if (err instanceof ApiError) error(503, serverProblem(err));
		throw err;
	}
};

export const actions = {
	keluar: async (event) => {
		await logout(event);
		redirect(303, '/masuk');
	}
} satisfies Actions;
