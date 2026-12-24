import { fail, redirect } from '@sveltejs/kit';
import { formatDate } from '#lib/date.ts';
import { getPeriod, getZones, periodPath, saveProblem } from '#lib/server/farm.ts';
import { readPeriodForm } from '#lib/server/period-form.ts';
import { userApi } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const [period, zones] = await Promise.all([
		getPeriod(event, event.params.id),
		getZones(event, event.params.id)
	]);
	return { period, zoneCount: zones.length };
};

export const actions = {
	simpan: async (event) => {
		const { values, errors, valid } = readPeriodForm(await event.request.formData());
		if (!valid) return fail(400, { values, errors });

		// Backend tidak memeriksa ini, padahal tanam setelah panen membuat umur tanaman negatif.
		const zones = await getZones(event, event.params.id);
		const firstHarvest = zones
			.flatMap(({ harvest_date }) => harvest_date ?? [])
			.sort()
			.at(0);
		if (firstHarvest && values.start_date > firstHarvest) {
			errors.start_date = `Sudah ada zona yang dipanen ${formatDate(firstHarvest)}. Tanggal tanam harus sebelum itu.`;
			return fail(400, { values, errors });
		}

		try {
			await userApi(event, periodPath(event.params.id), { method: 'PATCH', body: values });
		} catch (err) {
			return fail(503, { values, problem: saveProblem(err) });
		}
		redirect(303, '/musim');
	},
	hapus: async (event) => {
		try {
			await userApi(event, periodPath(event.params.id), { method: 'DELETE' });
		} catch (err) {
			return fail(503, { problem: saveProblem(err) });
		}
		redirect(303, '/musim');
	}
} satisfies Actions;
