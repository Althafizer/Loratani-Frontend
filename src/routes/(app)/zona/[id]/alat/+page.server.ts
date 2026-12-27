import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/server/api.ts';
import { devicePath, getAllDevices, getDevices } from '#lib/server/device.ts';
import { getZones, saveProblem } from '#lib/server/farm.ts';
import { text } from '#lib/server/form.ts';
import { userApi } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.depends('loratani:alat');
	const { zone } = await event.parent();
	const [devices, all, zones] = await Promise.all([
		getDevices(event, zone.id),
		getAllDevices(event),
		getZones(event, zone.planting_period_id)
	]);
	/** Satu alat hanya bisa menancap di satu petak, jadi yang sudah terpakai disebut tempatnya. */
	const used = await Promise.all(
		zones
			.filter(({ id, harvest_date }) => id !== zone.id && !harvest_date)
			.map(async ({ id, name }) => ({ name, devices: await getDevices(event, id) }))
	);
	return {
		devices,
		others: all
			?.filter(({ id }) => !devices?.some((device) => device.id === id))
			.map((device) => ({
				...device,
				usedIn: used.find(({ devices: list }) => list?.some(({ id }) => id === device.id))?.name
			}))
			// Yang siap dipasang di atas.
			.sort(
				(a, b) => Number(!!a.usedIn) - Number(!!b.usedIn) || Number(a.silent) - Number(b.silent)
			),
		now: Date.now()
	};
};

const deviceId = async (request: Request) => text(await request.formData(), 'device_node_id');

export const actions = {
	sambung: async (event) => {
		const device_node_id = await deviceId(event.request);
		try {
			await userApi(event, devicePath(event.params.id), {
				method: 'POST',
				body: { device_node_id }
			});
		} catch (err) {
			const taken = err instanceof ApiError && err.status === 409;
			return fail(503, {
				problem: taken ? 'Alat ini sedang dipakai di petak lain.' : saveProblem(err)
			});
		}
		redirect(303, `/zona/${event.params.id}#alat`);
	},
	lepas: async (event) => {
		const id = await deviceId(event.request);
		try {
			await userApi(event, `${devicePath(event.params.id)}/${encodeURIComponent(id)}`, {
				method: 'DELETE'
			});
		} catch (err) {
			return fail(503, { problem: saveProblem(err) });
		}
		redirect(303, `/zona/${event.params.id}`);
	}
} satisfies Actions;
