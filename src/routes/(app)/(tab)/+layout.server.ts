import { todayWib } from '#lib/date.ts';
import { currentSeason } from '#lib/season.ts';
import { expectsMore, withAiStatus } from '#lib/server/ai.ts';
import { getDevices } from '#lib/server/device.ts';
import { getConditions, getPeriods, getZones } from '#lib/server/farm.ts';
import type { LayoutServerLoad } from './$types';

/** Data satu musim untuk semua tab, jadi pindah tab tidak menunggu server lagi. */
export const load: LayoutServerLoad = async (event) => {
	event.depends('loratani:alat');
	const today = todayWib();
	const periods = await getPeriods(event);
	const chosen = event.url.searchParams.get('musim');
	const current = currentSeason(periods, today);
	const season = periods.find(({ id }) => id === chosen) ?? current;
	const zones = season ? await getZones(event, season.id) : [];
	const plots = await Promise.all(
		zones.map(async (zone) => {
			const [conditions, devices] = await Promise.all([
				getConditions(event, zone.id),
				zone.harvest_date ? [] : getDevices(event, zone.id)
			]);
			return { ...zone, conditions: withAiStatus(event.cookies, conditions), devices };
		})
	);
	return {
		today,
		season,
		/** Musim yang terbuka bukan yang sekarang. */
		otherSeason: season !== current,
		plots,
		waiting: plots.some(({ conditions }) => expectsMore(conditions)),
		now: Date.now()
	};
};
