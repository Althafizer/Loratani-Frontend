import { fail, redirect } from '@sveltejs/kit';
import { requestAdvice } from '#lib/server/ai.ts';
import { conditionPath, saveProblem } from '#lib/server/farm.ts';
import { userApi } from '#lib/server/session.ts';
import type { Actions } from './$types';

export const actions = {
	minta: async (event) => {
		const { id, catatan } = event.params;
		await requestAdvice(event, catatan);
		redirect(303, `/zona/${id}/catatan/${catatan}`);
	},
	hapus: async (event) => {
		try {
			await userApi(event, conditionPath(event.params.catatan), { method: 'DELETE' });
		} catch (err) {
			return fail(503, { problem: saveProblem(err) });
		}
		redirect(303, `/zona/${event.params.id}`);
	}
} satisfies Actions;
