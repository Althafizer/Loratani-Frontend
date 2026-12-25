/** Urutan dari yang terluas. Setiap tingkat disaring dengan pilihan tingkat sebelumnya. */
export const REGION_LEVELS = [
	{ key: 'provinsi', label: 'Provinsi' },
	{ key: 'kabupaten', label: 'Kabupaten/kota' },
	{ key: 'kecamatan', label: 'Kecamatan' },
	{ key: 'desa', label: 'Desa/kelurahan' }
] as const;

export type RegionLevel = (typeof REGION_LEVELS)[number]['key'];

/** Yang disimpan di zona hanya nama wilayah; teks kosong berarti belum diisi. */
export type RegionNames = Record<RegionLevel, string>;

export interface Region {
	code: string;
	name: string;
}
