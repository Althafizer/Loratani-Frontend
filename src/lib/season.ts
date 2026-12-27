import { daysBetween, formatDate } from './date.ts';
import type { Period } from './types.ts';

export type SeasonStatus = 'berjalan' | 'mendatang' | 'lewat';

type Dates = Pick<Period, 'start_date' | 'end_date'>;

export function seasonStatus(period: Dates, today: string): SeasonStatus {
	if (period.start_date > today) return 'mendatang';
	return period.end_date < today ? 'lewat' : 'berjalan';
}

/** Musim yang sedang berjalan; bila tidak ada, yang paling dekat akan mulai; lalu yang terakhir. */
export function currentSeason(periods: Period[], today: string): Period | undefined {
	const newestFirst = periods.toSorted((a, b) => b.start_date.localeCompare(a.start_date));
	return (
		newestFirst.find((period) => seasonStatus(period, today) === 'berjalan') ??
		newestFirst.findLast((period) => seasonStatus(period, today) === 'mendatang') ??
		newestFirst[0]
	);
}

/** Contoh: "Musim ini, 28 hari setelah tanam". */
export function seasonSummary(period: Dates & Pick<Period, 'name'>, today: string): string {
	const status = seasonStatus(period, today);
	const day = daysBetween(period.start_date, today);
	const state = {
		mendatang: `tanam ${-day} hari lagi`,
		lewat: `perkiraan panen ${formatDate(period.end_date)} sudah lewat`,
		berjalan: day === 0 ? 'ditanam hari ini' : `${day} hari setelah tanam`
	}[status];
	return `${period.name}, ${state}`;
}
