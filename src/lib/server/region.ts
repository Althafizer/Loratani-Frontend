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

type Event = Pick<RequestEvent, 'locals' | 'cookies'>;

async function backendRegions(event: Event, level: RegionLevel, code: string): Promise<Region[]> {
	const { path, parent } = SOURCES[level];
	const rows: Row[] = [];
	for (let page = 1; page <= MAX_PAGES; page++) {
		const query = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE) });
		if (parent) query.set(parent, code);
		const batch = await userApi<Row[]>(event, `/regional/${path}?${query}`);
		rows.push(...batch);
		if (batch.length < PER_PAGE) break;
	}
	return rows.map((row) => ({ code: row.kode, name: fullName(row) }));
}

/** Kode Kemendagri yang sama dengan backend dan BMKG, hanya ditulis dengan titik: 34.02.15. */
async function publicRegions(level: RegionLevel, code: string): Promise<Region[]> {
	const parent = code && `/${code.match(/\d\d/g)!.join('.')}`;
	const response = await fetch(`https://wilayah.id/api/${SOURCES[level].path}${parent}.json`, {
		signal: AbortSignal.timeout(3000)
	});
	if (!response.ok) throw new Error(`wilayah.id menjawab ${response.status}`);
	const { data } = (await response.json()) as { data: Region[] };
	return data.map(({ code, name }) => ({ code: code.replaceAll('.', ''), name }));
}

/** Semua wilayah di bawah `parentCode`, urut abjad. */
export async function getRegions(
	event: Event,
	level: RegionLevel,
	parentCode: string
): Promise<Region[]> {
	// Isinya sama, tetapi backend butuh 4 sampai 6 detik per daftar karena meneruskannya ke layanan lain.
	let regions = await publicRegions(level, parentCode).catch((err: unknown) => {
		console.error('wilayah.id gagal, memakai daftar dari backend', err);
		return [];
	});
	if (regions.length === 0) regions = await backendRegions(event, level, parentCode);
	return regions.sort((a, b) => a.name.localeCompare(b.name, 'id'));
}
