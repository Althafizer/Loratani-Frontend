import { todayWib } from '#lib/date.ts';
import { currentSeason } from '#lib/season.ts';
import { withAiStatus } from '#lib/server/ai.ts';
import { getConditions, getPeriods, getZones } from '#lib/server/farm.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const today = todayWib();
	const periods = await getPeriods(event);
	const chosen = event.url.searchParams.get('musim');
	const season = periods.find(({ id }) => id === chosen) ?? currentSeason(periods, today);
	const zones = season ? await getZones(event, season.id) : [];
	return {
		today,
		season,
		zones: await Promise.all(
			zones.map(async (zone) => ({
				...zone,
				conditions: withAiStatus(event.cookies, await getConditions(event, zone.id))
			}))
		)
	};
};
