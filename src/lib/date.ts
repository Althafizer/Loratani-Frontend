/** Semua tanggal di sini berupa teks YYYY-MM-DD, sama seperti di backend. */

const DAY_MS = 86_400_000;

function utc(date: string): Date {
	return new Date(`${date}T00:00:00Z`);
}

/** Tanggal hari ini di WIB. */
export function todayWib(now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
}

/** Tanggal hari ini di UTC, yaitu "hari ini" menurut backend. */
export function todayUtc(now = new Date()): string {
	return now.toISOString().slice(0, 10);
}

export function isDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = utc(value);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function daysBetween(from: string, to: string): number {
	return Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS);
}

/** Contoh: 1 Nov 2026. */
export function formatDate(date: string): string {
	return utc(date).toLocaleDateString('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

/** Contoh: Min, 29 Nov. */
export function formatDay(date: string): string {
	return utc(date).toLocaleDateString('id-ID', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});
}

export function addDays(date: string, days: number): string {
	return new Date(utc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Contoh: 1 Nov. */
export function formatShort(date: string): string {
	return utc(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function isBirthday(value: string): boolean {
	return isDate(value) && value >= '1900-01-01' && value <= todayWib();
}
