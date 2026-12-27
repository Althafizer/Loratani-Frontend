<script lang="ts">
	import { resolve } from '$app/paths';
	import LineChart from '#lib/components/LineChart.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import {
		dailySeries,
		formatNumber,
		isMeasured,
		PH_IDEAL,
		phStatus,
		SOIL_FIELDS
	} from '#lib/condition.ts';
	import { addDays, formatDate, formatShort } from '#lib/date.ts';
	import { NUTRIENT_NOTE } from '#lib/summary.ts';
	import type { Soil } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const metrics: { label: string; keys: (keyof Soil)[] }[] = [
		{ label: 'pH', keys: ['ph'] },
		{ label: 'Kelembapan tanah', keys: ['humidity'] },
		{ label: 'Suhu tanah', keys: ['temperature'] },
		{ label: 'Nitrogen, fosfor, kalium', keys: ['nitrogen', 'fosfor', 'kalium'] }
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

<svelte:head><title>Riwayat tanah {data.zone.name} · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: data.zone.id })}
	backLabel={data.zone.name}
	title="Riwayat tanah"
	subtitle="Semua hasil ukur yang Anda catat."
/>

<main class="flex flex-col gap-5 px-5 pt-2 lg:px-0">
	{#if data.conditions.length === 0}
		<p class="card">Belum ada hasil ukur di petak ini.</p>
	{:else}
		<div class="flex flex-col gap-5 lg:flex-row lg:gap-10">
			<div class="flex flex-col gap-2">
				<h2 id="jenis" class="font-semibold">Yang ditampilkan</h2>
				<div class="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-labelledby="jenis">
					{#each metrics as option (option.label)}
						<button
							type="button"
							aria-pressed={metric === option}
							onclick={() => (metric = option)}
							class="toggle"
						>
							{option.label}
						</button>
					{/each}
				</div>
			</div>
			<div class="flex flex-col gap-2">
				<h2 id="rentang" class="font-semibold">Berapa lama</h2>
				<div class="grid grid-cols-3 gap-2" role="group" aria-labelledby="rentang">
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
			</div>
		</div>

		{#if shown.length === 0}
			<p class="card">Tidak ada hasil ukur di waktu ini. Pilih waktu yang lebih lama.</p>
		{:else}
			<div
				class="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start lg:gap-7"
			>
				<div class="flex flex-col gap-5">
					{#if metric.keys.length > 1}<p class="text-sm text-muted">{NUTRIENT_NOTE}</p>{/if}
					{#each fields as { key, label, unit } (key)}
						{@const points = dailySeries(shown, key)}
						{#if points.length > 0}
							{@const lowest = points.reduce((a, b) => (b.value < a.value ? b : a))}
							{@const highest = points.reduce((a, b) => (b.value > a.value ? b : a))}
							<section class="flex flex-col gap-3 card">
								<h2 class="text-xl font-bold">
									{key === 'ph' ? 'pH (keasaman tanah)' : label}
								</h2>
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
										id: data.zone.id,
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
