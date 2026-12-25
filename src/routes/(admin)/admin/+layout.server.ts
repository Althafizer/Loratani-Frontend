import { error } from '@sveltejs/kit';
import { ApiError } from '#lib/server/api.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { getProfile } from '#lib/server/session.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	try {
		return { profile: await getProfile(event) };
	} catch (err) {
		if (err instanceof ApiError) error(503, serverProblem(err));
		throw err;
	}
};
