import { fail, redirect } from '@sveltejs/kit';
import { todayWib } from '#lib/date.ts';
import { cornersOf } from '#lib/geo.ts';
import { requestAdvice } from '#lib/server/ai.ts';
import { readConditionForm } from '#lib/server/condition-form.ts';
import { getDevices } from '#lib/server/device.ts';
import { getPeriod, getZone, saveProblem, zonePath } from '#lib/server/farm.ts';
import { userApi } from '#lib/server/session.ts';
import { text } from '#lib/server/form.ts';
import type { Condition } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { zone, conditions, today } = await event.parent();
	const wanted = event.url.searchParams.has('alat');
	const recorded = conditions.find(({ input_date }) => input_date === today);
	// Titik alatnya sama, jadi catatan kedua di hari yang sama akan ditolak backend.
	if (wanted && recorded) redirect(303, `/zona/${zone.id}/catatan/${recorded.id}`);
	const devices = recorded || zone.harvest_date ? [] : await getDevices(event, zone.id);
	return { device: devices?.find(({ usable }) => usable), wanted };
};

export const actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const zone = await getZone(event, event.params.id);
		const period = await getPeriod(event, zone.planting_period_id);
		const { values, errors, body } = readConditionForm(data, {
			start: period.start_date,
			today: todayWib(),
			corners: cornersOf(zone.geojson_data)
		});
		if (!body) return fail(400, { values, errors });

		// Backend menolak alat yang tidak tersambung; catatannya tetap harus tersimpan.
		const from = text(data, 'device_node_id');
		const device_node_id =
			from && (await getDevices(event, zone.id))?.some(({ id }) => id === from) ? from : undefined;

		let condition: Condition;
		try {
			condition = await userApi<Condition>(event, `${zonePath(zone.id)}/conditions`, {
				method: 'POST',
				body: { ...body, device_node_id }
			});
		} catch (err) {
			return fail(503, { values, problem: saveProblem(err) });
		}
		await requestAdvice(event, condition.id);
		redirect(303, `/zona/${zone.id}/catatan/${condition.id}`);
	}
} satisfies Actions;
