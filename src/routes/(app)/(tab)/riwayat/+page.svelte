<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LineChart from '#lib/components/LineChart.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import SelectField from '#lib/components/SelectField.svelte';
	import {
		dailySeries,
		formatNumber,
		isMeasured,
		PH_IDEAL,
		phStatus,
		SOIL_FIELDS,
		trendWords
	} from '#lib/condition.ts';
	import { addDays, formatDate, formatShort } from '#lib/date.ts';
	import { openSeason, plotTab } from '#lib/links.ts';
	import { canRecord } from '#lib/plot.ts';
	import { NUTRIENT_NOTE } from '#lib/summary.ts';
	import type { Soil } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const metrics: { label: string; keys: (keyof Soil)[] }[] = [
		{ label: 'Keasaman', keys: ['ph'] },
		{ label: 'Kelembapan', keys: ['humidity'] },
		{ label: 'Suhu', keys: ['temperature'] },
		{ label: 'Hara (N, P, K)', keys: ['nitrogen', 'fosfor', 'kalium'] }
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

	/** Yang dipilih lewat alamat, atau yang pH-nya bermasalah, atau yang sudah punya catatan. */
	const plot = $derived(
		data.plots.find(({ id }) => id === page.url.searchParams.get('petak')) ??
			data.plots.find(({ conditions: [latest] }) => latest && !phStatus(latest.ph).ok) ??
			data.plots.find(({ conditions }) => conditions.length > 0) ??
			data.plots[0]
	);
	type Choice = Event & { currentTarget: HTMLSelectElement };
	function openPlot({ currentTarget }: Choice): void {
		const next = data.plots.find(({ id }) => id === currentTarget.value)!;
		void goto(plotTab('riwayat', next), { replace: true, reset: false });
	}
	const showMetric = ({ currentTarget }: Choice) =>
		(metric = metrics.find(({ label }) => label === currentTarget.value)!);

	const to = $derived(plot.harvest_date ?? data.today);
	// Catatan bisa lebih awal dari tanam bila tanggal musim diubah belakangan.
	const start = $derived(
		[data.season!.start_date, ...plot.conditions.map(({ input_date }) => input_date)].sort()[0]
	);
	const from = $derived(range.days === Infinity ? start : addDays(to, 1 - range.days));
	const shown = $derived(
		plot.conditions.filter(({ input_date }) => input_date >= from && input_date <= to)
	);
	const listed = $derived(showAll ? shown : shown.slice(0, SHORT_LIST));
	const fields = $derived(SOIL_FIELDS.filter(({ key }) => metric.keys.includes(key)));
</script>

<svelte:head><title>Riwayat {plot.name} | Loratani</title></svelte:head>

<main class="flex flex-col gap-3 px-5 lg:gap-5 lg:px-0">
	<!-- Kepala tab sudah ada di atasnya, jadi jarak di laptop cukup sekali. -->
	<div class="-mx-5 lg:mx-0 lg:-mt-6">
		<PageHeader
			back={resolve(`/(app)/(tab)/sawah${openSeason()}`)}
			backLabel="Sawah"
			title="Riwayat tanah"
			tab
		/>
	</div>
	<div class="grid grid-cols-2 gap-3 lg:w-md">
		<SelectField
			label="Petak"
			options={Object.fromEntries(data.plots.map(({ id, name }) => [id, name]))}
			value={plot.id}
			onchange={openPlot}
		/>
		<SelectField
			label="Yang dilihat"
			options={Object.fromEntries(metrics.map(({ label }) => [label, label]))}
			value={metric.label}
			onchange={showMetric}
		/>
	</div>
	{#if plot.conditions.length === 0}
		<div class="flex flex-col gap-4 card lg:max-w-[44rem]">
			<p>Belum ada hasil ukur di {plot.name}.</p>
			{#if canRecord(plot, data.season!, data.today)}
				<a href={resolve('/(app)/zona/[id]/catat', { id: plot.id })} class="btn-primary">
					Catat kondisi pertama
				</a>
			{/if}
		</div>
	{:else}
		{#snippet choice()}
			<div class="grid grid-cols-3 gap-2" role="group" aria-label="Berapa lama">
				{#each ranges as option (option.label)}
					<button
						type="button"
						aria-pressed={range === option}
						onclick={() => (range = option)}
						class="toggle"
					>
						{option.label}
					</button>
				{/each}
			</div>
		{/snippet}

		{#if shown.length === 0}
			<div class="flex flex-col gap-4 card lg:max-w-[44rem]">
				<p>Tidak ada hasil ukur di waktu ini. Pilih waktu yang lebih lama.</p>
				{@render choice()}
			</div>
		{:else}
			<div
				class="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start lg:gap-7"
			>
				<div class="flex flex-col gap-5">
					{#if metric.keys.length > 1}<p class="text-sm text-muted">{NUTRIENT_NOTE}</p>{/if}
					{@render choice()}
					{#each fields as { key, label, unit } (key)}
						{@const points = dailySeries(shown, key)}
						{#if points.length > 0}
							{@const lowest = points.reduce((a, b) => (b.value < a.value ? b : a))}
							{@const highest = points.reduce((a, b) => (b.value > a.value ? b : a))}
							<section class="flex flex-col gap-3 card">
								<div>
									<h2 class="text-xl font-bold">
										{key === 'ph' ? 'pH (keasaman tanah)' : label}
									</h2>
									{#if trendWords(points)}
										<p class="font-semibold">
											{trendWords(points)}.
											{#if key === 'ph'}
												Hasil terakhir {phStatus(points.at(-1)!.value).label.toLowerCase()}.
											{/if}
										</p>
									{/if}
								</div>
								<LineChart
									{points}
									{from}
									{to}
									{label}
									{unit}
									ideal={key === 'ph' ? PH_IDEAL : undefined}
								/>
								<dl class="grid grid-cols-2 gap-4 border-t border-divider pt-4">
									{#each [['Paling rendah', lowest], ['Paling tinggi', highest]] as const as [name, point] (name)}
										<div>
											<dt>{name}</dt>
											<dd>
												<span class="text-2xl font-bold">{formatNumber(point.value)} {unit}</span>
												<span class="block text-sm text-muted">{formatShort(point.date)}</span>
											</dd>
										</div>
									{/each}
								</dl>
							</section>
						{:else}
							<p class="card">{label} tidak diukur di waktu ini.</p>
						{/if}
					{/each}
				</div>

				<section class="flex flex-col gap-1 card">
					<h2 class="text-xl font-bold">Semua hasil ukur</h2>
					<p class="text-sm text-muted">
						{metric.keys.length > 1 ? 'Urutannya nitrogen, fosfor, kalium. ' : ''}Bila diukur
						beberapa kali sehari, grafik memakai nilai tengahnya.
					</p>
					<ul class="divide-y divide-divider">
						{#each listed as condition (condition.id)}
							<li>
								<a
									href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
										id: plot.id,
										catatan: condition.id
									})}
									class="-mx-2 my-1 flex min-h-14 items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-selected"
								>
									<span class="flex-1">
										{formatDate(condition.input_date)}
										{#if condition.device_node_id}
											<span class="block text-sm text-muted">dari alat</span>
										{/if}
									</span>
									<span
										class={[
											'text-right text-lg leading-tight font-bold',
											metric.keys[0] === 'ph' && !phStatus(condition.ph).ok && 'text-danger'
										]}
									>
										{fields.some(({ key }) => isMeasured(key, condition))
											? fields
													.map(({ key }) =>
														isMeasured(key, condition) ? formatNumber(condition[key]) : '–'
													)
													.join(' / ')
											: 'Tidak diukur'}
										{#if metric.keys[0] === 'ph'}
											<span class="block text-sm font-semibold">
												{phStatus(condition.ph).label}
											</span>
										{/if}
									</span>
									<Icon name="next" class="size-6 text-muted" />
								</a>
							</li>
						{/each}
					</ul>
					{#if shown.length > listed.length}
						<button type="button" class="link self-start" onclick={() => (showAll = true)}>
							Tampilkan {shown.length - listed.length} lagi
						</button>
					{/if}
				</section>
			</div>
		{/if}
	{/if}
</main>
