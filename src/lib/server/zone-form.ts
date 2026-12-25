import { areaM2, crossesItself, parsePoints } from '#lib/geo.ts';
import { REGION_LEVELS, type RegionNames } from '#lib/region.ts';
import type { Point } from '#lib/types.ts';
import { text } from './form.ts';

function pointsError(points: Point[] | null): string | undefined {
	if (!points) return 'Batas zona tidak terbaca. Hapus titik, lalu gambar lagi.';
	if (points.length < 3) return 'Tandai minimal 3 sudut sawah di peta.';
	if (crossesItself(points)) return 'Garis batas bersilangan. Geser titik atau gambar ulang.';
	if (areaM2(points) < 1) return 'Zona terlalu kecil. Geser titik agar lebih luas.';
}

/** Zona lama belum punya lokasi. Isinya selalu lengkap atau kosong semua. */
export const hasRegion = (names: RegionNames) => REGION_LEVELS.every(({ key }) => names[key]);

/**
 * `plantable` salah untuk zona yang sudah dipanen: hanya nama dan catatan yang diperiksa.
 * `regionRequired` salah untuk zona lama tanpa lokasi: boleh dibiarkan kosong semua.
 */
export function readZoneForm(data: FormData, { plantable = true, regionRequired = true } = {}) {
	const values = {
		name: text(data, 'name').trim(),
		variety: text(data, 'variety').trim(),
		description: text(data, 'description').trim(),
		provinsi: text(data, 'provinsi').trim(),
		kabupaten: text(data, 'kabupaten').trim(),
		kecamatan: text(data, 'kecamatan').trim(),
		desa: text(data, 'desa').trim()
	};
	const points = parsePoints(text(data, 'points'));
	const errors: Partial<Record<keyof typeof values | 'points', string>> = {};

	if (!values.name) errors.name = 'Nama zona wajib diisi.';
	else if ([...values.name].length > 100) errors.name = 'Nama zona maksimal 100 huruf.';
	if (plantable) {
		if (!values.variety) errors.variety = 'Varietas wajib diisi.';
		else if ([...values.variety].length > 100) errors.variety = 'Varietas maksimal 100 huruf.';
		if (regionRequired || REGION_LEVELS.some(({ key }) => values[key])) {
			for (const { key, label } of REGION_LEVELS) {
				if (!values[key]) errors[key] = `${label} wajib diisi.`;
				else if ([...values[key]].length > 100) errors[key] = `${label} maksimal 100 huruf.`;
			}
		}
		const problem = pointsError(points);
		if (problem) errors.points = problem;
	}

	return { values, points: points ?? [], errors, valid: Object.keys(errors).length === 0 };
}
