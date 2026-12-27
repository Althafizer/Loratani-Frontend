<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatNumber, isMeasured, phStatus, SOIL_FIELDS } from '#lib/condition.ts';
	import { sinceLabel, urgentProblem, type Device } from '#lib/device.ts';
	import { TONES, type Tone } from '#lib/looks.ts';
	import Badge from './Badge.svelte';
	import Icon from './Icon.svelte';

	let {
		device,
		now,
		place,
		full = false,
		children
	}: {
		device: Device;
		now: number;
		/** Nama petaknya, bila halaman memuat alat beberapa petak. */
		place?: string;
		/** Dengan angka tanah, semua masalah, dan petunjuk teknisinya. */
		full?: boolean;
		/** Tombol di bawah angka. */
		children?: Snippet;
	} = $props();

	const urgent = $derived(urgentProblem(device));
	const tone = $derived<Tone>(
		urgent ? (urgent.level === 'kritis' ? 'danger' : 'warn') : device.unknown ? 'none' : 'good'
	);
	const problems = $derived(full ? device.problems : urgent ? [urgent] : []);
	const soil = $derived(full && !device.silent ? device.soil : null);
	const climate = $derived(
		SOIL_FIELDS.filter(
			({ key }) => soil && (key === 'humidity' || key === 'temperature') && isMeasured(key, soil)
		)
	);
	const nutrients = $derived(
		SOIL_FIELDS.filter(({ key, unit }) => soil && unit === 'ppm' && isMeasured(key, soil))
	);
	const BATTERY = {
		cukup: ['good', 'Baterai cukup'],
		lemah: ['warn', 'Baterai hampir habis'],
		habis: ['danger', 'Baterai habis']
	} as const;
	const SIGNAL = { bagus: ['good', 'Sinyal bagus'], lemah: ['warn', 'Sinyal lemah'] } as const;
</script>

<section class="flex flex-col gap-4 card">
	<div class="flex items-center gap-3.5">
		<span
			class={['flex size-12 shrink-0 items-center justify-center rounded-2xl', TONES[tone].color]}
		>
			<Icon name="device" />
		</span>
		<div class="min-w-0 flex-1 leading-snug">
			<h2 class="text-xl font-bold break-words">{device.name}{place && ` di ${place}`}</h2>
			<p>
				{#if device.unknown}
					Keadaannya belum bisa dibaca. Coba lagi nanti.
				{:else if !device.at}
					Belum pernah mengirim angka
				{:else if device.silent}
					Terakhir mengirim {sinceLabel(device.at, now)}
				{:else}
					Mengirim angka {sinceLabel(device.at, now)}
				{/if}
			</p>
		</div>
	</div>
	<!-- Alat yang diam bisa saja baterainya sudah habis, jadi keadaannya tidak disebut. -->
	{#if device.simulated || (!device.unknown && !device.silent)}
		<div class="flex flex-wrap gap-2">
			{#if !device.unknown && !device.silent}
				<Badge tone={BATTERY[device.battery][0]} icon="battery">{BATTERY[device.battery][1]}</Badge>
				<Badge tone={SIGNAL[device.signal][0]} icon="signal">{SIGNAL[device.signal][1]}</Badge>
			{/if}
			{#if device.simulated}<Badge tone="none" icon="cube">Data simulasi</Badge>{/if}
		</div>
	{/if}

	{#each problems as { code, title, level, steps, technician, parts } (code)}
		<div
			class={[
				'flex flex-col gap-2 rounded-2xl p-4',
				TONES[level === 'kritis' ? 'danger' : level === 'info' ? 'none' : 'warn'].color
			]}
		>
			<h3 class="text-lg leading-snug font-bold">{title}</h3>
			<ol class="flex list-decimal flex-col gap-1.5 pl-5 text-ink">
				{#each steps as step (step)}<li class="pl-1">{step}</li>{/each}
			</ol>
			{#if full && technician.length > 0}
				<details class="text-ink">
					<summary class="flex min-h-13 cursor-pointer items-center font-semibold underline">
						Untuk teknisi
					</summary>
					<ol class="flex list-decimal flex-col gap-1.5 pl-5">
						{#each technician as step (step)}<li class="pl-1">{step}</li>{/each}
					</ol>
					<p class="pt-2">
						Kode {code}.{#if parts.length > 0}
							Suku cadang: {parts.join(', ')}.{/if}
					</p>
				</details>
			{/if}
		</div>
	{/each}

	{#if soil}
		<dl class="grid grid-cols-2 gap-4 border-t border-divider pt-4">
			<div class="col-span-2">
				<dt>pH (keasaman tanah)</dt>
				<dd class="flex flex-wrap items-baseline gap-x-2.5">
					<b class="text-[2.75rem] leading-none tabular-nums">{formatNumber(soil.ph)}</b>
					<b class={phStatus(soil.ph).ok ? 'text-good' : 'text-danger'}>
						{phStatus(soil.ph).label}
					</b>
				</dd>
			</div>
			{#each climate as { key, label, unit } (key)}
				<div class="flex flex-col justify-between">
					<dt>{label}</dt>
					<dd class="text-2xl font-bold tabular-nums">{formatNumber(soil[key])} {unit}</dd>
				</div>
			{/each}
		</dl>
		{#if nutrients.length > 0}
			<p class="text-sm text-muted">
				Perkiraan hara:
				{nutrients
					.map(({ key, label }) => `${label.toLowerCase()} ${formatNumber(soil[key])}`)
					.join(', ')} ppm. Jangan dipakai menentukan takaran pupuk.
			</p>
		{/if}
	{/if}
	{@render children?.()}
</section>
