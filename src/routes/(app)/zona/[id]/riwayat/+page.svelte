<script lang="ts">
	import { resolve } from '$app/paths';
	import LineChart from '#lib/components/LineChart.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { dailySeries, formatNumber, PH_IDEAL, phStatus, SOIL_FIELDS } from '#lib/condition.ts';
	import { addDays, formatDate, formatShort } from '#lib/date.ts';
	import type { Soil } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const metrics: { label: string; keys: (keyof Soil)[] }[] = [
		{ label: 'pH', keys: ['ph'] },
		{ label: 'Kelembapan', keys: ['humidity'] },
		{ label: 'Suhu', keys: ['temperature'] },
		{ label: 'NPK', keys: ['nitrogen', 'fosfor', 'kalium'] }
	];
	const ranges = [
		{ label: '7 hari', days: 7 },
		{ label: '30 hari', days: 30 },
		{ label: 'Musim ini', days: Infinity }
	];
	const SHORT_LIST = 5;

	let metric = $state.raw(metrics[0]);
	let range = $state.raw(ranges[2]);
	let showAll = $state(false);

	const to = $derived(data.zone.harvest_date ?? data.today);
	// Catatan bisa lebih awal dari tanam bila tanggal musim diubah belakangan.
	const start = $derived(
		[data.period.start_date, ...data.conditions.map(({ input_date }) => input_date)].sort()[0]
	);
	const from = $derived(range.days === Infinity ? start : addDays(to, 1 - range.days));
	const shown = $derived(
		data.conditions.filter(({ input_date }) => input_date >= from && input_date <= to)
	);
	const listed = $derived(showAll ? shown : shown.slice(0, SHORT_LIST));
	const fields = $derived(SOIL_FIELDS.filter(({ key }) => metric.keys.includes(key)));
</script>

<svelte:head><title>Riwayat data tanah · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: data.zone.id })}
	backLabel={data.zone.name}
	title="Riwayat data tanah"
	subtitle={data.zone.name}
/>

<main class="flex flex-col gap-[18px] p-5">
	<div class="flex flex-wrap gap-2" role="group" aria-label="Jenis data">
		{#each metrics as option (option.label)}
			<button
				type="button"
				aria-pressed={metric === option}
				onclick={() => (metric = option)}
				class="h-11 rounded-xl bg-white px-4 text-[15px] aria-pressed:bg-forest aria-pressed:font-bold aria-pressed:text-white"
			>
				{option.label}
			</button>
		{/each}
	</div>
	<div
		class="grid grid-cols-3 gap-1 rounded-[14px] bg-divider p-1"
		role="group"
		aria-label="Rentang waktu"
	>
		{#each ranges as option (option.label)}
			<button
				type="button"
				aria-pressed={range === option}
				onclick={() => (range = option)}
				class="h-11 rounded-[11px] text-[15px] text-muted aria-pressed:bg-white aria-pressed:font-bold aria-pressed:text-ink"
			>
				{option.label}
			</button>
		{/each}
	</div>

	{#if shown.length === 0}
		<p class="card text-muted">
			{data.conditions.length === 0
				? 'Belum ada pengukuran di zona ini.'
				: 'Tidak ada pengukuran di rentang waktu ini.'}
		</p>
	{:else}
		{#each fields as { key, label, unit } (key)}
			{@const points = dailySeries(shown, key)}
			{@const lowest = points.reduce((a, b) => (b.value < a.value ? b : a))}
			{@const highest = points.reduce((a, b) => (b.value > a.value ? b : a))}
			<section class="flex flex-col gap-3 card">
				<div class="flex items-baseline justify-between gap-3">
					<h2 class="text-xl font-bold">{label}</h2>
					<span class="text-sm text-muted">{formatShort(from)} – {formatShort(to)}</span>
				</div>
				<LineChart
					{points}
					{from}
					{to}
					{label}
					{unit}
					ideal={key === 'ph' ? PH_IDEAL : undefined}
				/>
				<dl class="grid grid-cols-3 gap-2">
					{#each [['Terendah', formatNumber(lowest.value), formatShort(lowest.date)], ['Tertinggi', formatNumber(highest.value), formatShort(highest.date)], ['Hari diukur', points.length, 'di rentang ini']] as [name, value, detail] (name)}
						<div class="rounded-[14px] bg-canvas p-3">
							<dt class="text-[13px] text-muted">{name}</dt>
							<dd>
								<span class="text-[22px] font-bold">{value}</span>
								<span class="block text-xs text-muted">{detail}</span>
							</dd>
						</div>
					{/each}
				</dl>
			</section>
		{/each}

		<section class="flex flex-col gap-2 card">
			<h2 class="text-xl font-bold">Pengukuran</h2>
			<p class="text-[13px] text-muted">
				Bila diukur lebih dari sekali sehari, grafik memakai nilai tengahnya.
			</p>
			<ul class="divide-y divide-divider">
				{#each listed as condition (condition.id)}
					<li>
						<a
							href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
								id: data.zone.id,
								catatan: condition.id
							})}
							class="flex min-h-14 items-center justify-between gap-3 py-2"
						>
							<span class="font-semibold underline">{formatDate(condition.input_date)}</span>
							<span
								class={[
									'text-right text-lg font-bold',
									metric.keys[0] === 'ph' && !phStatus(condition.ph).ok && 'text-danger'
								]}
							>
								{fields.map(({ key }) => formatNumber(condition[key])).join(' / ')}
							</span>
						</a>
					</li>
				{/each}
			</ul>
			{#if shown.length > listed.length}
				<button
					type="button"
					class="min-h-11 text-[15px] font-semibold underline"
					onclick={() => (showAll = true)}
				>
					Tampilkan {shown.length - listed.length} lagi
				</button>
			{/if}
		</section>
	{/if}
</main>
