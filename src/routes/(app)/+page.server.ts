import { todayWib } from '#lib/date.ts';
import { currentSeason } from '#lib/season.ts';
import { withAiStatus } from '#lib/server/ai.ts';
import { getDevices } from '#lib/server/device.ts';
import { getConditions, getPeriods, getZones } from '#lib/server/farm.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.depends('loratani:alat');
	const today = todayWib();
	const periods = await getPeriods(event);
	const chosen = event.url.searchParams.get('musim');
	const season = periods.find(({ id }) => id === chosen) ?? currentSeason(periods, today);
	const zones = season ? await getZones(event, season.id) : [];
	return {
		today,
		season,
		zones: await Promise.all(
			zones.map(async (zone) => {
				const [conditions, devices] = await Promise.all([
					getConditions(event, zone.id),
					zone.harvest_date ? null : getDevices(event, zone.id)
				]);
				return { ...zone, conditions: withAiStatus(event.cookies, conditions), devices };
			})
		),
		now: Date.now()
	};
};
