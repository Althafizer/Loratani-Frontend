import {
	advisedCondition,
	ageLabel,
	formatNumber,
	freshRecommendations,
	phStatus,
	STALE_DAYS
} from './condition.ts';
import { daysBetween } from './date.ts';
import { lampOf, type Device } from './device.ts';
import type { Mark } from './marks.svelte.ts';
import { growthOf, SYMPTOM_COLORS, type PlotLook } from './paddy.ts';
import type { Tool } from './tools.ts';
import type { ConditionWithAi, Period, Zone } from './types.ts';

/** Petak beserta catatannya, dari yang terbaru. */
export type Plot = Zone & { conditions: ConditionWithAi[] };

export type PlotStatus = 'asam' | 'basa' | 'baik' | 'lama' | 'kosong' | 'panen';

/** Kata di papan pada gambar. */
export const STATUS_LABELS: Record<PlotStatus, string> = {
	asam: 'Terlalu asam',
	basa: 'Terlalu basa',
	baik: 'Keasaman baik',
	lama: 'Perlu diukur lagi',
	kosong: 'Belum pernah diukur',
	panen: 'Sudah panen'
};

/** Pesan server masih memakai kata "zona"; di layar petani selalu "petak". */
export const inPlotWords = (text: string) =>
	text.replace(/\bzona\b/g, 'petak').replace(/\bZona\b/g, 'Petak');

export const isStale = (condition: ConditionWithAi, today: string) =>
	daysBetween(condition.input_date, today) >= STALE_DAYS;

/** Keadaan satu petak sebagai kalimat; bagian kedua yang ditekankan. */
export function plotSentence(name: string, status: PlotStatus): [lead: string, accent: string] {
	return {
		asam: [`Tanah ${name}`, 'terlalu asam'],
		basa: [`Tanah ${name}`, 'terlalu basa'],
		baik: [`Keasaman tanah ${name}`, 'baik'],
		lama: [name, 'perlu diukur lagi'],
		kosong: [name, 'belum pernah diukur'],
		panen: [name, 'sudah dipanen']
	}[status] as [string, string];
}

/** Contoh: "Keasaman (pH) 4,9. Diukur kemarin." */
export function measuredNote({ conditions }: Plot, today: string): string | undefined {
	const latest = conditions.at(0);
	return (
		latest &&
		`Keasaman (pH) ${formatNumber(latest.ph)}. Diukur ${ageLabel(latest.input_date, today).toLowerCase()}.`
	);
}

export const canRecord = (zone: Zone, season: Period, today: string) =>
	!zone.harvest_date && season.start_date <= today;

export interface Task {
	/** Makin kecil makin mendesak. */
	rank: 0 | 1 | 2 | 3;
	title: string;
	/** Judulnya ditulis AI, bukan aplikasi. */
	fromAi: boolean;
	tool: Tool;
	/** Tindakannya mencatat pengukuran, bukan membaca saran. */
	measure: boolean;
}

/**
 * Catatan yang sarannya masih berlaku. Saran dari pengukuran sebelumnya hanya dipakai bila pH-nya
 * dulu dan sekarang sama-sama baik: saran dolomit tidak boleh bertahan di tanah yang sudah pulih.
 * Catatan dari alat disalin server tiap hari tanpa sarannya, jadi cukup keadaan pH-nya tidak berubah.
 */
export function advisedNow(conditions: ConditionWithAi[]): ConditionWithAi | undefined {
	const advised = advisedCondition(conditions);
	if (!advised || advised === conditions[0]) return advised;
	const [before, now] = [advised, conditions[0]].map(({ ph }) => phStatus(ph));
	return before.label === now.label && (now.ok || conditions[0].device_node_id)
		? advised
		: undefined;
}

/** Yang ditunggu sesudah semua saran ditandai. "Tidak cocok" berarti belum ada yang dikerjakan. */
export const markedNote = (statuses: (Mark['status'] | undefined)[]): string =>
	statuses.includes('selesai')
		? 'Sarannya sudah dikerjakan. Tunggu dulu, lalu ukur lagi.'
		: 'Sarannya tidak cocok. Tanyakan ke penyuluh.';

/** `markedNote` untuk petak yang pH-nya masih bermasalah; `undefined` bila masih ada saran. */
export function waitingNote(
	{ harvest_date, conditions }: Plot,
	markOf: (recommendationId: string) => Mark['status'] | undefined
): string | undefined {
	const advised = advisedNow(conditions);
	if (harvest_date || !advised || phStatus(conditions[0].ph).ok) return undefined;
	const statuses = freshRecommendations(advised).map(({ id }) => markOf(id));
	return statuses.includes(undefined) ? undefined : markedNote(statuses);
}

const MEASURE = { fromAi: false, tool: 'alat', measure: true } as const;

/** Satu tindakan terpenting untuk satu petak, atau `undefined` bila tidak ada yang mendesak. */
export function taskOf(
	plot: Plot,
	season: Period,
	today: string,
	isMarked: (recommendationId: string) => boolean
): Task | undefined {
	if (!canRecord(plot, season, today)) return undefined;
	const latest = plot.conditions.at(0);
	if (!latest) return { rank: 3, title: 'Ukur tanahnya untuk pertama kali', ...MEASURE };

	const bad = !phStatus(latest.ph).ok;
	const advised = advisedNow(plot.conditions);
	if (bad && !advised) {
		const title =
			latest.ai === 'menunggu' ? 'Tunggu, AI sedang menyusun saran' : 'Minta saran untuk petak ini';
		return { rank: 0, title, fromAi: false, tool: 'buku', measure: false };
	}
	const stale = isStale(latest, today);
	const remeasure: Task = { rank: bad ? 0 : 2, title: 'Ukur lagi tanahnya', ...MEASURE };
	// Saran dari pengukuran lama tidak ditampilkan bersama papan "Perlu diukur lagi".
	if (stale && !bad) return remeasure;
	const open = advised && freshRecommendations(advised).find(({ id }) => !isMarked(id));
	if (open) {
		return {
			rank: bad ? 0 : 1,
			title: open.title,
			fromAi: true,
			tool: /dolomit|kapur/i.test(open.title)
				? 'dolomit'
				: /\bukur/i.test(open.title)
					? 'alat'
					: 'buku',
			measure: false
		};
	}
	return stale ? remeasure : undefined;
}

/**
 * Keadaan untuk papan dan kalimat. Hanya pH yang punya rentang yang disepakati, jadi hanya pH yang
 * bisa membuat petak bermasalah. pH yang baik tetapi sudah lama tidak disebut baik.
 */
export function plotStatus({ harvest_date, conditions }: Plot, today: string): PlotStatus {
	const latest = conditions.at(0);
	if (harvest_date) return 'panen';
	if (!latest) return 'kosong';
	const { ok, label } = phStatus(latest.ph);
	if (!ok) return label === 'Terlalu asam' ? 'asam' : 'basa';
	return isStale(latest, today) ? 'lama' : 'baik';
}

/** Isi gambar petak menurut umur tanaman dan catatan petani. */
export function plotLook(plot: Plot, season: Period, today: string): PlotLook {
	const latest = plot.conditions.at(0);
	return {
		growth: growthOf(plot, season, latest, today),
		leaf: latest?.leaf_color ?? null,
		oldLeaf: latest?.leaf_condition.map((symptom) => SYMPTOM_COLORS[symptom]).find(Boolean),
		problem: !plot.harvest_date && latest !== undefined && !phStatus(latest.ph).ok
	};
}

/** Keadaan dan tugas satu petak, dipakai Beranda, Sawah, dan Saran. */
export function assess(
	plot: Plot & { devices: Device[] | null },
	season: Period,
	today: string,
	markOf: (recommendationId: string) => Mark['status'] | undefined
) {
	return {
		plot,
		status: plotStatus(plot, today),
		lamp: lampOf(plot.devices),
		task: taskOf(plot, season, today, (id) => markOf(id) !== undefined),
		waiting: waitingNote(plot, markOf)
	};
}

/** Semua petak, dari yang paling perlu dilihat. Yang tanahnya bermasalah tetap di atas selama ditunggu. */
export function byUrgency<T extends { task?: Task; waiting?: string }>(items: T[]): T[] {
	const order = ({ task, waiting }: T) => task?.rank ?? (waiting ? 0 : 4);
	return items.toSorted((a, b) => order(a) - order(b));
}

/** Petak yang punya tugas, dari yang paling mendesak. */
export const byRank = <T extends { task?: Task }>(items: T[]): (T & { task: Task })[] =>
	items
		.flatMap((item) => (item.task ? [{ ...item, task: item.task }] : []))
		.sort((a, b) => a.task.rank - b.task.rank);

const join = (names: string[]) =>
	names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}`;

/**
 * Kalimat pembuka beranda: sawah saya kenapa. Petak yang pH-nya bermasalah selalu disebut, juga
 * sesudah semua sarannya ditandai; bila tidak ada, petak yang tugasnya paling atas. Bagian kedua
 * yang ditekankan.
 */
export function farmSentence(plots: { plot: Plot; status: PlotStatus; task?: Task }[]): {
	lead: string;
	accent: string;
	status?: PlotStatus;
} {
	const growing = plots.filter(({ status }) => status !== 'panen');
	if (growing.length === 0) return { lead: 'Semua petak', accent: 'sudah dipanen' };
	const bad = growing.filter(({ status }) => status === 'asam' || status === 'basa');
	const [top] = bad.length > 0 ? bad : byRank(growing);
	if (!top) return { lead: 'Tidak ada yang mendesak', accent: 'hari ini' };

	const group = bad.length > 0 ? bad : growing.filter(({ status }) => status === top.status);
	const names = join(group.map(({ plot }) => plot.name));
	const subject =
		group.length === 1
			? names
			: group.length === growing.length
				? 'semua petak'
				: names.length > 32
					? `${group.length} petak`
					: names;
	const [lead, accent] = plotSentence(subject, top.status);
	const state = group.every(({ status }) => status === top.status)
		? accent
		: 'terlalu asam atau basa';
	const waiting = bad.length > 0 && bad.every(({ task }) => !task || task.measure);
	return {
		lead: lead[0].toUpperCase() + lead.slice(1),
		accent: waiting ? `masih ${state}` : state,
		status: top.status
	};
}
