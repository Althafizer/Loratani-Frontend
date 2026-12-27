import type { Condition, Phase, Recommendation, Soil, Symptom } from './types.ts';
import { daysBetween } from './date.ts';

export const PHASES: Record<Phase, string> = {
	vegetatif: 'Vegetatif',
	generatif: 'Generatif',
	pemasakan: 'Pemasakan'
};

/** Arti tiap fase untuk yang belum mengenal istilahnya. */
export const PHASE_NOTES: Record<Phase, string> = {
	vegetatif: 'padi masih tumbuh daun dan anakan',
	generatif: 'padi bunting dan berbunga',
	pemasakan: 'bulir mengisi dan menguning'
};

export const SYMPTOMS: Record<Symptom, string> = {
	daun_tua_menguning: 'Daun tua menguning',
	bercak_coklat: 'Bercak cokelat',
	daun_jingga_kemerahan: 'Daun jingga/kemerahan',
	ujung_daun_kering: 'Ujung daun kering',
	tidak_ada_gejala: 'Tidak ada gejala'
};

/** Skala Bagan Warna Daun dengan warna dari desain. */
export const LEAF_COLORS = [
	{ scale: 2, hex: '#C2CF5A', label: 'Pucat' },
	{ scale: 3, hex: '#93B43F', label: 'Hijau muda' },
	{ scale: 4, hex: '#5F8F32', label: 'Hijau' },
	{ scale: 5, hex: '#3A6626', label: 'Hijau tua' }
];

/** Contoh: "Hijau muda (skala 3)". Kosong bila warnanya bukan dari bagan. */
export function leafLabel(hex: string): string {
	const color = LEAF_COLORS.find((item) => item.hex === hex.toUpperCase());
	return color ? `${color.label} (skala ${color.scale})` : '';
}

interface SoilField {
	key: keyof Soil;
	label: string;
	unit: string;
	min: number;
	max: number;
	/** Boleh dikosongkan, karena tidak semua alat ukur menunjukkannya. */
	optional?: true;
}

/** Batas pH dan kelembapan sama dengan backend; sisanya hanya untuk menangkap salah ketik. */
export const SOIL_FIELDS: SoilField[] = [
	{ key: 'ph', label: 'pH tanah', unit: '', min: 0, max: 14 },
	{ key: 'humidity', label: 'Kelembapan tanah', unit: '%', min: 0, max: 100, optional: true },
	{ key: 'temperature', label: 'Suhu tanah', unit: '°C', min: 0, max: 60, optional: true },
	{ key: 'nitrogen', label: 'Nitrogen', unit: 'ppm', min: 0, max: 10_000, optional: true },
	{ key: 'fosfor', label: 'Fosfor', unit: 'ppm', min: 0, max: 10_000, optional: true },
	{ key: 'kalium', label: 'Kalium', unit: 'ppm', min: 0, max: 10_000, optional: true }
];

/**
 * Angka untuk yang tidak diukur. Layanan AI membuang angka 0 selain pH, jadi tidak sampai dibaca
 * sebagai tanah yang kering, dingin, atau kurang hara.
 * shortcut: backend mewajibkan angkanya; ganti menjadi `null` bila backend sudah menerima kosong.
 */
export const UNMEASURED = 0;

/** Hanya pH yang selalu diukur. */
export const isMeasured = (key: keyof Soil, soil: Soil): boolean =>
	soil[key] !== UNMEASURED || !SOIL_FIELDS.some((field) => field.key === key && field.optional);

/** Angka yang wajib, jadi disebut sebelum petani mulai mengisi. */
export const TOOL_NEEDS = 'Siapkan alat ukur pH tanah. Angka lain boleh dikosongkan.';

export const CAUTION = 'Untuk takaran pupuk dan kapur (dolomit), tanyakan ke penyuluh pertanian.';

/** Satu-satunya rentang ideal yang sudah disepakati di desain. */
export const PH_IDEAL = { min: 5.5, max: 7 };

export function phStatus(ph: number): { ok: boolean; label: string } {
	if (ph < PH_IDEAL.min) return { ok: false, label: 'Terlalu asam' };
	if (ph > PH_IDEAL.max) return { ok: false, label: 'Terlalu basa' };
	return { ok: true, label: 'Baik' };
}

/** Pengukuran selama ini atau lebih dianggap perlu diulang. */
export const STALE_DAYS = 4;

export function ageLabel(date: string, today: string): string {
	const days = daysBetween(date, today);
	return days <= 0 ? 'Hari ini' : days === 1 ? 'Kemarin' : `${days} hari lalu`;
}

/**
 * Perkiraan fase dari tanggal panen. Pada padi, fase generatif sekitar 35 hari dan pemasakan
 * sekitar 30 hari untuk semua varietas (IRRI); yang berbeda adalah lama fase vegetatif.
 */
export function expectedPhase(date: string, harvest: string): Phase {
	const left = daysBetween(date, harvest);
	return left <= 30 ? 'pemasakan' : left <= 65 ? 'generatif' : 'vegetatif';
}

export function formatNumber(value: number): string {
	return value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

/** AI menyimpan satu jawaban sebagai beberapa rekomendasi yang waktunya berdekatan. */
const ANSWER_MS = 3 * 60_000;

/** Rekomendasi yang dibuat setelah catatan terakhir diubah, dari yang pertama dibuat AI. */
export function freshRecommendations(condition: Condition): Recommendation[] {
	// Catatan dari alat diperbarui server tiap alat mengirim, jadi yang dipakai jawaban terakhir.
	const since = condition.device_node_id
		? Math.max(...condition.recommendations.map((item) => Date.parse(item.created_at))) - ANSWER_MS
		: Date.parse(condition.updated_at);
	return condition.recommendations
		.filter(({ created_at }) => Date.parse(created_at) >= since)
		.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}

/** Catatan terbaru yang sudah punya rekomendasi; rekomendasi catatan lain dianggap diganti. */
export function advisedCondition<T extends Condition>(newestFirst: T[]): T | undefined {
	return newestFirst.find((condition) => freshRecommendations(condition).length > 0);
}

/** Contoh: "Turun dari 5,6 menjadi 4,9". Kosong bila baru sekali diukur. */
export function trendWords(series: { value: number }[]): string {
	if (series.length < 2) return '';
	const [first, last] = [series[0], series.at(-1)!].map(({ value }) => value);
	const [from, to] = [first, last].map(formatNumber);
	return from === to
		? `Tetap ${to}, sama seperti pertama diukur`
		: `${last > first ? 'Naik' : 'Turun'} dari ${from} menjadi ${to}`;
}

/** Satu nilai per hari (median), dari tanggal terlama. Kosong bila tidak pernah diukur. */
export function dailySeries(conditions: Condition[], key: keyof Soil) {
	const byDate = new Map<string, number[]>();
	for (const condition of conditions) {
		if (!isMeasured(key, condition)) continue;
		const values = byDate.get(condition.input_date) ?? [];
		byDate.set(condition.input_date, [...values, condition[key]]);
	}
	return [...byDate]
		.map(([date, values]) => {
			const sorted = values.toSorted((a, b) => a - b);
			const middle = sorted.length / 2;
			return { date, value: (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2 };
		})
		.sort((a, b) => a.date.localeCompare(b.date));
}
