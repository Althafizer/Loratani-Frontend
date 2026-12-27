import type { PlotStatus } from './plot.ts';

/** Garis ikon di kotak 24 x 24. Selalu dipasang bersama kata. */
export const ICONS = {
	cube: 'M12 3 4 7.5v9l8 4.5 8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
	home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
	field:
		'M12 4 2.5 9.5 12 15l9.5-5.5zM7.25 6.75l9.5 5.5M16.75 6.75l-9.5 5.5M2.5 14.5 12 20l9.5-5.5',
	season:
		'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5zM4 10h16M8 3v4M16 3v4',
	account: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6',
	advice:
		'M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.1 1 1.9v1.2h5v-1.2c0-.8.4-1.4 1-1.9A6 6 0 0 0 12 3.5z',
	history: 'M4 4v16h16M7.5 14.5l3.5-4 3 2.5 5-6.5',
	back: 'm15 18-6-6 6-6',
	next: 'm9 18 6-6-6-6',
	add: 'M12 5v14M5 12h14',
	check: 'm4.5 12.5 5 5 10-11',
	warn: 'M12 3.5 22 20.5H2zM12 10v4.5M12 17.6v.1',
	clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5V12l3 2',
	unknown: 'M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.1-1.5 2.3M12 18.4v.1',
	harvest:
		'M12 21V9M12 9c-3 0-4.5-2-4.5-5C10.5 4 12 6 12 9c0-3 1.5-5 4.5-5 0 3-1.5 5-4.5 5M12 15c-3 0-4.5-1.5-4.5-4M12 15c3 0 4.5-1.5 4.5-4',
	none: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8',
	speaker: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
	stop: 'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
	text: 'M2.5 18.5 7.5 6l5 12.5M4.2 14.5h6.6M14 18.5l3.7-9 3.8 9M15.3 15.5h4.8',
	target: 'M12 3v6M12 15v6M3 12h6M15 12h6',
	pin: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
	phone:
		'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM10.5 18.5h3',
	edit: 'm4 20 1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
	logout:
		'M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10M15.5 16.5 20 12l-4.5-4.5M20 12H9.5',
	users:
		'M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.9.7 3 2.3 3 5.2',
	device: 'M8 3h8v7H8zM12 10v3M7.5 13h9v3h-9zM9 16v5M12 16v5M15 16v5',
	battery: 'M3.5 7.5h14v9h-14zM20.5 10.5v3M7 10.5v3M10.5 10.5v3',
	signal: 'M5 19.5v-3M10 19.5v-7M15 19.5v-11M20 19.5v-15',
	rain: 'M7 15a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6-.7A4.3 4.3 0 0 1 17.5 15zM8.5 18.5v2M12.5 18.5v2M16.5 18.5v2',
	send: 'M4 20l1.3-4A8.2 8.2 0 1 1 8.2 19zM9 9.2c0 3 2.8 5.8 5.8 5.8l1-1.6-2-1.2-1 .8a5 5 0 0 1-1.8-1.8l.8-1-1.2-2z'
};

export type IconName = keyof typeof ICONS;

/** Arti warna status. `none`: tidak dinilai, atau belum ada data. */
export type Tone = 'danger' | 'warn' | 'good' | 'none';

export const TONES: Record<Tone, { color: string; icon: IconName }> = {
	danger: { color: 'bg-danger-soft text-danger-ink', icon: 'warn' },
	warn: { color: 'bg-warn-soft text-warn-ink', icon: 'clock' },
	good: { color: 'bg-good-soft text-good-ink', icon: 'check' },
	none: { color: 'bg-divider text-ink', icon: 'none' }
};

/** Rupa tiap keadaan petak. `solid` untuk papan di atas gambar, `ink` untuk tulisan biasa. */
export const STATUS_LOOKS: Record<
	PlotStatus,
	{ tone: Tone; icon: IconName; solid: string; ink: string }
> = {
	asam: { tone: 'danger', icon: 'warn', solid: 'bg-danger text-white', ink: 'text-danger' },
	basa: { tone: 'danger', icon: 'warn', solid: 'bg-danger text-white', ink: 'text-danger' },
	baik: { tone: 'good', icon: 'check', solid: 'bg-good text-white', ink: 'text-good' },
	lama: { tone: 'warn', icon: 'clock', solid: 'bg-warn-strong text-warn-ink', ink: 'text-warn' },
	kosong: { tone: 'none', icon: 'unknown', solid: 'bg-[#46524b] text-white', ink: 'text-muted' },
	panen: { tone: 'none', icon: 'harvest', solid: 'bg-[#5f4413] text-white', ink: 'text-muted' }
};
