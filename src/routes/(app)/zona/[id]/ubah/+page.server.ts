import { fail, redirect } from '@sveltejs/kit';
import { areaM2, cornersOf, toPolygon } from '#lib/geo.ts';
import { getZone, getZones, saveProblem, zonePath } from '#lib/server/farm.ts';
import { userApi } from '#lib/server/session.ts';
import { hasRegion, readZoneForm } from '#lib/server/zone-form.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { zone } = await event.parent();
	const zones = await getZones(event, zone.planting_period_id);
	return {
		regionRequired: hasRegion(zone),
		others: zones
			.filter(({ id }) => id !== zone.id)
			.map(({ name, geojson_data }) => ({ name, points: cornersOf(geojson_data) }))
	};
};

export const actions = {
	simpan: async (event) => {
		const data = await event.request.formData();
		const zone = await getZone(event, event.params.id);
		const harvested = zone.harvest_date !== null;
		const { values, points, errors, valid } = readZoneForm(data, {
			plantable: !harvested,
			regionRequired: hasRegion(zone)
		});
		if (!valid) return fail(400, { values, points, errors });

		const { name, description, variety, ...region } = values;
		// Batas yang tidak diubah tidak dikirim, agar luas dan bentuk aslinya tetap utuh.
		const moved = JSON.stringify(points) !== JSON.stringify(cornersOf(zone.geojson_data));
		try {
			await userApi(event, zonePath(zone.id), {
				method: 'PATCH',
				body: {
					name,
					description,
					...(!harvested && { variety }),
					...(!harvested && hasRegion(region) && region),
					...(!harvested && moved && { wide_m2: areaM2(points), geojson_data: toPolygon(points) })
				}
			});
		} catch (err) {
			return fail(503, { values, points, problem: saveProblem(err) });
		}
		redirect(303, `/zona/${zone.id}`);
	},
	hapus: async (event) => {
		const zone = await getZone(event, event.params.id);
		try {
			await userApi(event, zonePath(zone.id), { method: 'DELETE' });
		} catch (err) {
			return fail(503, { problem: saveProblem(err) });
		}
		redirect(303, `/sawah?musim=${zone.planting_period_id}`);
	}
} satisfies Actions;
