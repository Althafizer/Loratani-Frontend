import { getDevices } from '#lib/server/device.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.depends('loratani:alat');
	return { devices: await getDevices(event, event.params.id), now: Date.now() };
};
