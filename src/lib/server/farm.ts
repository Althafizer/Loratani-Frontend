import { error, type RequestEvent } from '@sveltejs/kit';
import type { Condition, Period, Zone } from '#lib/types.ts';
import { ApiError } from './api.ts';
import { serverProblem } from './messages.ts';
import { userApi } from './session.ts';

type Event = Pick<RequestEvent, 'locals' | 'cookies'>;

/** Untuk `load`: kegagalan menjadi halaman error. */
async function read<T>(event: Event, path: string): Promise<T> {
	try {
		return await userApi<T>(event, path);
	} catch (err) {
		// 400 berarti id di alamat bukan UUID. Data milik orang lain juga dijawab 404.
		if (err instanceof ApiError && [400, 404].includes(err.status)) {
			error(404, 'Data tidak ditemukan.');
		}
		error(503, serverProblem(err));
	}
}

export const periodPath = (id: string) => `/periods/${encodeURIComponent(id)}`;
export const zonePath = (id: string) => `/zones/${encodeURIComponent(id)}`;

export const conditionPath = (id: string) => `/conditions/${encodeURIComponent(id)}`;

export const getPeriods = (event: Event) => read<Period[]>(event, '/periods');
export const getPeriod = (event: Event, id: string) => read<Period>(event, periodPath(id));
export const getZone = (event: Event, id: string) => read<Zone>(event, zonePath(id));

export async function getZones(event: Event, periodId: string): Promise<Zone[]> {
	const zones = await read<Zone[]>(event, `${periodPath(periodId)}/zones`);
	return zones.sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }));
}

/** Semua catatan kondisi zona, dari yang terbaru. */
export async function getConditions(event: Event, zoneId: string): Promise<Condition[]> {
	const days = await read<{ conditions: Condition[] }[]>(event, `${zonePath(zoneId)}/conditions`);
	return days.flatMap(({ conditions }) => conditions);
}

/** Untuk form action: kegagalan menjadi pesan yang bisa ditampilkan di atas form. */
export function saveProblem(err: unknown): string {
	if (err instanceof ApiError && err.status === 404) {
		return 'Data ini sudah tidak ada. Mungkin sudah dihapus dari perangkat lain.';
	}
	if (err instanceof ApiError && err.status === 409 && err.message.includes('koordinat')) {
		return 'Sudah ada catatan di titik dan tanggal yang sama. Geser titik pengukuran, atau ubah catatan yang lama.';
	}
	if (err instanceof ApiError && err.status === 409) {
		return 'Zona ini sudah dipanen, jadi datanya tidak bisa diubah lagi. Muat ulang halaman.';
	}
	return serverProblem(err);
}
