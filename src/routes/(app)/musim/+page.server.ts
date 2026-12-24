import { todayWib } from '#lib/date.ts';
import { getPeriods } from '#lib/server/farm.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const periods = await getPeriods(event);
	return {
		today: todayWib(),
		periods: periods.sort((a, b) => b.start_date.localeCompare(a.start_date))
	};
};
