import { error, fail, redirect } from '@sveltejs/kit';
import { areaM2, cornersOf, toPolygon } from '#lib/geo.ts';
import { getPeriod, getZones, periodPath, saveProblem } from '#lib/server/farm.ts';
import { userApi } from '#lib/server/session.ts';
import { readZoneForm } from '#lib/server/zone-form.ts';
import type { Zone } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

function periodId(url: URL): string {
	return url.searchParams.get('musim') || error(404, 'Musim tanam tidak ditemukan.');
}

export const load: PageServerLoad = async (event) => {
	const id = periodId(event.url);
	const [period, zones] = await Promise.all([getPeriod(event, id), getZones(event, id)]);
	return {
		period,
		others: zones.map(({ name, geojson_data }) => ({ name, points: cornersOf(geojson_data) }))
	};
};

export const actions = {
	default: async (event) => {
		const { values, points, errors, valid } = readZoneForm(await event.request.formData());
		if (!valid) return fail(400, { values, points, errors });

		let zone: Zone;
		try {
			zone = await userApi<Zone>(event, `${periodPath(periodId(event.url))}/zones`, {
				method: 'POST',
				body: {
					...values,
					description: values.description || null,
					wide_m2: areaM2(points),
					geojson_data: toPolygon(points)
				}
			});
		} catch (err) {
			return fail(503, { values, points, problem: saveProblem(err) });
		}
		redirect(303, `/zona/${zone.id}`);
	}
} satisfies Actions;
