import { fail, redirect } from '@sveltejs/kit';
import { isDate, todayUtc, todayWib } from '#lib/date.ts';
import { getPeriod, getZone, saveProblem, zonePath } from '#lib/server/farm.ts';
import { text } from '#lib/server/form.ts';
import { userApi } from '#lib/server/session.ts';
import type { Actions } from './$types';

function harvestError(date: string, start: string): string | undefined {
	if (!isDate(date)) return 'Isi tanggal panen yang benar.';
	if (date < start) return 'Tanggal panen tidak boleh sebelum tanggal tanam.';
	if (date > todayWib()) return 'Tanggal panen tidak boleh setelah hari ini.';
	// Backend memakai tanggal UTC, yang baru berganti pukul 07.00 WIB.
	if (date > todayUtc()) return 'Panen hari ini baru bisa disimpan setelah pukul 07.00 WIB.';
}

export const actions = {
	default: async (event) => {
		const harvest_date = text(await event.request.formData(), 'harvest_date');
		const zone = await getZone(event, event.params.id);
		const period = await getPeriod(event, zone.planting_period_id);
		const error = harvestError(harvest_date, period.start_date);
		if (error) return fail(400, { harvest_date, error });

		try {
			await userApi(event, `${zonePath(zone.id)}/harvest`, {
				method: 'PATCH',
				body: { harvest_date }
			});
		} catch (err) {
			return fail(503, { harvest_date, problem: saveProblem(err) });
		}
		redirect(303, `/zona/${zone.id}`);
	}
} satisfies Actions;
