/** Petak dan catatan buatan untuk berkas `*.test.ts`. */
import { addDays } from './date.ts';
import type { Ring } from './iso.ts';
import type { Plot } from './plot.ts';
import type { AiStatus, ConditionWithAi, Period, Point } from './types.ts';

export const TODAY = '2026-12-26';
export const SEASON: Period = {
	id: 'musim',
	name: 'Musim ini',
	description: null,
	start_date: '2026-11-28',
	end_date: '2027-03-28'
};

/** Batas dalam meter: x ke timur, y ke utara. */
export const plot = (
	name: string,
	meters: Ring,
	conditions: ConditionWithAi[] = [],
	rest: Partial<Plot> = {}
): Plot => {
	const ring = meters.map(([x, y]): Point => [107.75 + x / 110_600, -6.35 + y / 110_600]);
	return {
		id: name,
		planting_period_id: SEASON.id,
		name,
		description: null,
		wide_m2: 4000,
		geojson_data: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
		variety: 'Inpari 32',
		provinsi: '',
		kabupaten: '',
		kecamatan: '',
		desa: '',
		harvest_date: null,
		conditions,
		...rest
	};
};

/** Catatan `age` hari lalu. Judul saran dipakai juga sebagai id-nya. */
export function condition(
	ph: number,
	age: number,
	advice: string[] = [],
	ai: AiStatus = advice.length > 0 ? 'ada' : 'belum'
): ConditionWithAi {
	const input_date = addDays(TODAY, -age);
	const time = `${input_date}T01:00:00.000Z`;
	const id = `catatan-${age}`;
	return {
		id,
		zone_id: 'petak',
		input_date,
		coordinate: { lat: -6.351234, lng: 107.751234 },
		ph,
		humidity: 61.8,
		temperature: 28.5,
		nitrogen: 38,
		fosfor: 20,
		kalium: 92,
		phase: 'vegetatif',
		leaf_color: '#93B43F',
		leaf_condition: ['daun_tua_menguning'],
		notes: null,
		created_at: time,
		updated_at: time,
		recommendations: advice.map((title) => ({
			id: title,
			condition_id: id,
			title,
			description: `${title} pelan-pelan.\nUkur lagi setelah 1–2 minggu.`,
			created_at: time
		})),
		ai
	};
}
