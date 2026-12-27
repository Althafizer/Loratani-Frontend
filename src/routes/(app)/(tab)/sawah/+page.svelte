<script lang="ts">
	import { resolve } from '$app/paths';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import FieldScene from '#lib/components/FieldScene.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LinkRow from '#lib/components/LinkRow.svelte';
	import PlotRow from '#lib/components/PlotRow.svelte';
	import { openSeason } from '#lib/links.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import { assess, byUrgency } from '#lib/plot.ts';
	import { SAWAH_3D } from '#lib/sawah3d.ts';
	import { seasonSummary } from '#lib/season.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const season = $derived(data.season!);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
	const plots = $derived(
		data.plots.map((plot) => assess(plot, season, data.today, (id) => marks.get(id)?.status))
	);
	let now = $derived(data.now);
</script>

<svelte:head><title>Sawah | Loratani</title></svelte:head>
<DevicePoll active={data.plots.some(({ devices }) => devices?.length)} bind:now />

<main
	data-hold={marks.ready ? undefined : true}
	class="flex flex-col gap-5 px-5 pt-1 lg:gap-7 lg:px-0"
>
	<div>
		<h1 class="text-3xl font-bold lg:text-4xl">Sawah Anda</h1>
		<p class="break-words text-muted">
			{seasonSummary(season, data.today)}
		</p>
	</div>
	<div class="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:gap-7">
		<div
			class="-mx-5 lg:mx-0 lg:self-start lg:overflow-hidden lg:rounded-3xl lg:bg-stage lg:pb-4 lg:shadow-card"
		>
			<div class="lg:mx-auto lg:max-w-[44rem]">
				<FieldScene {plots} {season} today={data.today} />
			</div>
		</div>
		<section class="flex flex-col gap-2.5" aria-labelledby="petak">
			<h2 id="petak" class="text-xl font-bold">Semua petak</h2>
			<ul class="rows">
				{#each byUrgency(plots) as item (item.plot.id)}
					<li><PlotRow {...item} today={data.today} /></li>
				{/each}
			</ul>
			<a href={resolve(`/(app)/zona/baru?musim=${season.id}`)} class="mt-1.5 btn-outline">
				<Icon name="add" />Tambah petak
			</a>
		</section>
	</div>
	<!-- Di laptop ketiganya sudah ada di menu samping. -->
	<section class="flex flex-col gap-2.5 lg:hidden" aria-labelledby="lainnya">
		<h2 id="lainnya" class="text-xl font-bold">Lihat juga</h2>
		<ul class="rows">
			<li>
				<LinkRow
					href={resolve(`/(app)/(tab)/riwayat${openSeason()}`)}
					icon="history"
					title="Riwayat tanah"
					note="Keasaman tanah naik atau turun"
				/>
			</li>
			<li>
				<LinkRow
					href={resolve('/(app)/musim')}
					icon="season"
					title="Musim tanam"
					note="Ganti musim atau ubah tanggalnya"
				/>
			</li>
		</ul>
		<a href={SAWAH_3D} rel="external" class="btn-outline">
			<Icon name="cube" />Lihat simulasi sawah 3D
		</a>
	</section>
</main>
