import { todayWib } from '#lib/date.ts';
import { expectsMore, withAiStatus } from '#lib/server/ai.ts';
import { getConditions, getPeriod, getZone } from '#lib/server/farm.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const [zone, list] = await Promise.all([
		getZone(event, event.params.id),
		getConditions(event, event.params.id)
	]);
	const conditions = withAiStatus(event.cookies, list);
	return {
		today: todayWib(),
		zone,
		period: await getPeriod(event, zone.planting_period_id),
		/** Dari yang terbaru. */
		conditions,
		waiting: expectsMore(conditions)
	};
};
