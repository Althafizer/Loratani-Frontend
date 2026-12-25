import type { RequestEvent } from '@sveltejs/kit';
import type { Region, RegionLevel } from '#lib/region.ts';
import { userApi } from './session.ts';

interface Row {
	kode: string;
	nama: string;
	tipe?: string;
}

const SOURCES: Record<RegionLevel, { path: string; parent?: string; digits: number }> = {
	provinsi: { path: 'provinces', digits: 0 },
	kabupaten: { path: 'regencies', parent: 'provinsi', digits: 2 },
	kecamatan: { path: 'districts', parent: 'kota', digits: 4 },
	desa: { path: 'villages', parent: 'kecamatan', digits: 6 }
};

/** Batas terbesar yang diterima backend. */
const PER_PAGE = 100;
const MAX_PAGES = 10;

export const isRegionLevel = (value: string): value is RegionLevel => Object.hasOwn(SOURCES, value);

export function isParentCode(level: RegionLevel, code: string): boolean {
	const { digits } = SOURCES[level];
	return code.length === digits && /^\d*$/.test(code);
}

/** Kabupaten dan kota bisa bernama sama, jadi jenisnya harus ikut di nama yang disimpan. */
function fullName({ nama, tipe }: Row): string {
	const name = nama.trim();
	if (tipe !== 'kabupaten' && tipe !== 'kota') return name;
	if (/^(kabupaten|kab\.?|kota)\s/i.test(name)) return name;
	return `${tipe === 'kota' ? 'Kota' : 'Kabupaten'} ${name}`;
}

/** Semua wilayah di bawah `parentCode`, urut abjad. */
export async function getRegions(
	event: Pick<RequestEvent, 'locals' | 'cookies'>,
	level: RegionLevel,
	parentCode: string
): Promise<Region[]> {
	const { path, parent } = SOURCES[level];
	const rows: Row[] = [];
	for (let page = 1; page <= MAX_PAGES; page++) {
		const query = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE) });
		if (parent) query.set(parent, parentCode);
		const batch = await userApi<Row[]>(event, `/regional/${path}?${query}`);
		rows.push(...batch);
		if (batch.length < PER_PAGE) break;
	}
	return rows
		.map((row) => ({ code: row.kode, name: fullName(row) }))
		.sort((a, b) => a.name.localeCompare(b.name, 'id'));
}
