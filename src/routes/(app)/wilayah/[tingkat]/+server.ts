import { error, json } from '@sveltejs/kit';
import { ApiError } from '#lib/server/api.ts';
import { serverProblem } from '#lib/server/messages.ts';
import { getRegions, isParentCode, isRegionLevel } from '#lib/server/region.ts';
import type { RequestHandler } from './$types';

/** Endpoint tidak mewarisi setelan dari `+layout.server.ts`. */
export { config } from '../../../+layout.server.ts';

/** Daftar wilayah untuk pilihan lokasi zona. `induk` adalah kode wilayah di atasnya. */
export const GET: RequestHandler = async (event) => {
	const level = event.params.tingkat;
	const parent = event.url.searchParams.get('induk') ?? '';
	if (!isRegionLevel(level) || !isParentCode(level, parent)) error(404, 'Wilayah tidak ditemukan.');

	try {
		const regions = await getRegions(event, level, parent);
		// Daftar kosong tidak disimpan browser, karena bisa berarti layanannya sedang bermasalah.
		const headers = { 'cache-control': regions.length ? 'private, max-age=86400' : 'no-store' };
		return json(regions, { headers });
	} catch (err) {
		if (err instanceof ApiError) error(503, serverProblem(err));
		throw err;
	}
};
