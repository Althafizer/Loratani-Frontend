import { resolve } from '$app/paths';
import { page } from '$app/state';
import type { Period, Zone } from './types.ts';

/** Musim yang sedang dibuka ikut ke tab lain, bila dipilih sendiri oleh petani. */
export function openSeason(): '' | `?musim=${string}` {
	const season = page.url.searchParams.get('musim');
	return season ? `?musim=${encodeURIComponent(season)}` : '';
}

/**
 * Alamat sebuah tab yang langsung menampilkan satu petak. Musimnya ditulis hanya bila berbeda dari
 * yang sedang terbuka, supaya pindah tab tidak memuat ulang data yang sama.
 */
export function plotTab(tab: 'saran' | 'riwayat', { id, planting_period_id }: Zone) {
	const open = (page.data as { season?: Period }).season;
	const season =
		open?.id === planting_period_id ? page.url.searchParams.get('musim') : planting_period_id;
	const query = new URLSearchParams({ ...(season && { musim: season }), petak: id });
	return resolve(`/(app)/(tab)/${tab}?${query.toString()}`);
}
