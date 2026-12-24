<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import AiState from '#lib/components/AiState.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhBadge from '#lib/components/PhBadge.svelte';
	import PlantAge from '#lib/components/PlantAge.svelte';
	import Recommendations from '#lib/components/Recommendations.svelte';
	import ZoneMap from '#lib/components/ZoneMap.svelte';
	import {
		advisedCondition,
		ageLabel,
		dailySeries,
		formatNumber,
		freshRecommendations,
		PH_IDEAL,
		PHASES,
		SOIL_FIELDS,
		STALE_DAYS
	} from '#lib/condition.ts';
	import { daysBetween, formatDate } from '#lib/date.ts';
	import { cornersOf, formatArea } from '#lib/geo.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const zone = $derived(data.zone);
	const latest = $derived(data.conditions.at(0));
	const advised = $derived(advisedCondition(data.conditions));
	const points = $derived(cornersOf(zone.geojson_data));
	const phSeries = $derived(dailySeries(data.conditions, 'ph'));
	const canRecord = $derived(!zone.harvest_date && data.period.start_date <= data.today);
	const id = $derived({ id: zone.id });
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
	const link = 'flex min-h-11 items-center text-[15px] font-semibold text-forest underline';
</script>

{#snippet record(primary: boolean)}
	<a
		href={resolve('/(app)/zona/[id]/catat', id)}
		class={primary
			? 'btn-primary'
			: 'flex h-14 items-center justify-center rounded-[14px] bg-forest text-[17px] font-semibold text-white'}
	>
		Catat kondisi tanaman
	</a>
{/snippet}

<svelte:head><title>{zone.name} · Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<PageHeader
	back={resolve(`/(app)?musim=${data.period.id}`)}
	backLabel="Beranda"
	title={zone.name}
	subtitle="{zone.variety} · {data.period.name}"
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if latest}
		<AiState condition={latest} harvested={zone.harvest_date !== null} />
		{#if advised}
			<Recommendations
				items={freshRecommendations(advised)}
				date={advised.input_date}
				{zone}
				{marks}
			/>
		{/if}
		{#if data.conditions.some(({ recommendations }) => recommendations.length > 0)}
			<a href={resolve('/(app)/zona/[id]/rekomendasi', id)} class={[link, 'self-center']}>
				Riwayat rekomendasi zona ini
			</a>
		{/if}

		{#if canRecord && daysBetween(latest.input_date, data.today) >= STALE_DAYS}
			<div class="flex flex-col gap-3 rounded-2xl bg-warn-soft p-4 text-warn">
				<p>
					<b class="block text-[17px]">
						Data sudah {daysBetween(latest.input_date, data.today)} hari
					</b>
					Ukur lagi supaya rekomendasi sesuai kondisi sekarang.
				</p>
				{@render record(false)}
			</div>
		{/if}

		<section class="card">
			<div class="flex items-center justify-between gap-3">
				<h2 class="text-xl font-bold">Kondisi tanah</h2>
				<span class="text-sm text-muted">{ageLabel(latest.input_date, data.today)}</span>
			</div>
			<dl>
				{#each SOIL_FIELDS.slice(0, 3) as { key, label, unit } (key)}
					<div class="flex items-center justify-between border-b border-divider py-3">
						<div>
							<dt class="text-[15px] text-muted">{label}</dt>
							<dd class="text-[28px] leading-tight font-bold">
								{formatNumber(latest[key])}
								{unit}
							</dd>
						</div>
						{#if key === 'ph'}<PhBadge ph={latest.ph} />{/if}
					</div>
				{/each}
			</dl>
			<p class="pt-3 pb-2 text-[15px] text-muted">Hara NPK, mg/kg</p>
			<dl class="grid grid-cols-3 gap-2">
				{#each [['N', latest.nitrogen], ['P', latest.fosfor], ['K', latest.kalium]] as const as [name, value] (name)}
					<div class="rounded-xl bg-canvas p-2.5 text-center">
						<dt class="text-sm text-muted">{name}</dt>
						<dd class="text-[22px] font-bold">{formatNumber(value)}</dd>
					</div>
				{/each}
			</dl>
		</section>

		<section class="flex flex-col gap-2 card">
			<div class="flex items-center justify-between">
				<h2 class="text-xl font-bold">pH sejak tanam</h2>
				<a href={resolve('/(app)/zona/[id]/riwayat', id)} class={link}>Semua grafik</a>
			</div>
			<LineChart
				points={phSeries}
				from={[data.period.start_date, phSeries[0].date].sort()[0]}
				to={[zone.harvest_date ?? data.today, phSeries.at(-1)!.date].sort()[1]}
				label="pH tanah"
				ideal={PH_IDEAL}
			/>
		</section>
	{:else}
		<section class="flex flex-col gap-3 card">
			<h2 class="text-xl font-bold">Belum ada pengukuran</h2>
			<p class="text-muted">
				{#if canRecord}
					Catat data tanah dan kondisi daun. AI akan menyusun rekomendasi dari catatan itu.
				{:else if zone.harvest_date}
					Tidak ada kondisi yang dicatat sampai zona ini dipanen.
				{:else}
					Kondisi bisa dicatat mulai hari tanam.
				{/if}
			</p>
			{#if canRecord}{@render record(true)}{/if}
		</section>
	{/if}

	<section class="flex flex-col gap-3 card">
		<div class="flex items-center justify-between">
			<h2 class="text-xl font-bold">Musim tanam</h2>
			<a href={resolve('/(app)/zona/[id]/musim', id)} class={link}>Atur</a>
		</div>
		<PlantAge start={data.period.start_date} harvest={zone.harvest_date} today={data.today} />
		<p class="text-[15px] text-muted">
			Tanggal tanam {formatDate(data.period.start_date)}
			{#if latest}<br />Fase terakhir dicatat: <b>{PHASES[latest.phase]}</b>{/if}
		</p>
		{#if canRecord && latest}{@render record(false)}{/if}
	</section>

	<section class="flex flex-col gap-3 card">
		<div class="flex items-center justify-between">
			<h2 class="text-xl font-bold">Lahan</h2>
			<a href={resolve('/(app)/zona/[id]/ubah', id)} class={link}>Ubah zona</a>
		</div>
		<ZoneMap {points} label="Peta {zone.name}" />
		<p><span class="text-muted">Luas</span> <b>{formatArea(zone.wide_m2)}</b></p>
		{#if zone.description}
			<p class="break-words whitespace-pre-line text-muted">{zone.description}</p>
		{/if}
	</section>
</main>
