import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ parent, params }) => {
	const { conditions } = await parent();
	const condition = conditions.find(({ id }) => id === params.catatan);
	return { condition: condition ?? error(404, 'Catatan tidak ditemukan.') };
};
