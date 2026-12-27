import { fail, redirect } from '@sveltejs/kit';
import { saveProblem } from '#lib/server/farm.ts';
import { readPeriodForm } from '#lib/server/period-form.ts';
import { userApi } from '#lib/server/session.ts';
import type { Period } from '#lib/types.ts';
import type { Actions } from './$types';

export const actions = {
	default: async (event) => {
		const { values, errors, valid } = readPeriodForm(await event.request.formData());
		if (!valid) return fail(400, { values, errors });

		let period: Period;
		try {
			period = await userApi<Period>(event, '/periods', { method: 'POST', body: values });
		} catch (err) {
			return fail(503, { values, problem: saveProblem(err) });
		}
		redirect(303, `/sawah?musim=${period.id}`);
	}
} satisfies Actions;
