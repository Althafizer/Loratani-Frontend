import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Alamat lama; isinya sekarang di tab bersama petak lain. */
export const load: PageServerLoad = async ({ parent }) => {
	const { zone } = await parent();
	redirect(307, `/riwayat?musim=${zone.planting_period_id}&petak=${zone.id}`);
};
