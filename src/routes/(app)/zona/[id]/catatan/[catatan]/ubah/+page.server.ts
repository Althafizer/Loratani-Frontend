import { fail, redirect } from '@sveltejs/kit';
import { todayWib } from '#lib/date.ts';
import { cornersOf } from '#lib/geo.ts';
import { requestAdvice } from '#lib/server/ai.ts';
import { readConditionForm } from '#lib/server/condition-form.ts';
import { conditionPath, getPeriod, getZone, saveProblem } from '#lib/server/farm.ts';
import { userApi } from '#lib/server/session.ts';
import type { Actions } from './$types';

export const actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const { id, catatan } = event.params;
		const zone = await getZone(event, id);
		const period = await getPeriod(event, zone.planting_period_id);
		const { values, errors, body } = readConditionForm(data, {
			start: period.start_date,
			today: todayWib(),
			corners: cornersOf(zone.geojson_data)
		});
		if (!body) return fail(400, { values, errors });

		try {
			await userApi(event, conditionPath(catatan), { method: 'PATCH', body });
		} catch (err) {
			return fail(503, { values, problem: saveProblem(err) });
		}
		await requestAdvice(event, catatan);
		redirect(303, `/zona/${zone.id}/catatan/${catatan}`);
	}
} satisfies Actions;
