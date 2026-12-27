<script lang="ts">
	import { resolve } from '$app/paths';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import FieldScene from '#lib/components/FieldScene.svelte';
	import LinkRow from '#lib/components/LinkRow.svelte';
	import TaskCard from '#lib/components/TaskCard.svelte';
	import { CAUTION } from '#lib/condition.ts';
	import { barisHujan, hujanZona, judulHujan, lokasiLengkap, type HujanDesa } from '#lib/cuaca.ts';
	import { devicesSummary } from '#lib/device.ts';
	import { openSeason } from '#lib/links.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import { assess, byRank, farmSentence } from '#lib/plot.ts';
	import { seasonSummary } from '#lib/season.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const season = $derived(data.season!);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);

	// Tanda di browser baru terbaca setelah halaman hidup; sampai itu tugasnya ditahan (`held`).
	const plots = $derived(
		data.plots.map((plot) => assess(plot, season, data.today, (id) => marks.get(id)?.status))
	);
	const tasks = $derived(byRank(plots));
	const main = $derived(tasks.at(0));
	const sentence = $derived(farmSentence(plots));
	/** Kata terpanjang yang tidak dipecah; makin panjang, hurufnya makin kecil supaya tetap dua baris. */
	const longest = $derived(Math.max(sentence.lead.length, sentence.accent.length));
	/** Ditulis di bawah kalimat besar hanya bila semua petak yang ditunggu menunggu hal yang sama. */
	const waitingFor = $derived.by(() => {
		const bad = plots.filter(({ status }) => status === 'asam' || status === 'basa');
		const notes = new Set(bad.map(({ waiting }) => waiting));
		return notes.size === 1 ? [...notes][0] : undefined;
	});

	const growing = $derived(data.plots.filter(({ harvest_date }) => !harvest_date));
	const devices = $derived(devicesSummary(growing.map((plot) => plot.devices)));
	const hasDevice = $derived(growing.some((plot) => plot.devices?.length));
	let now = $derived(data.now);

	/** Kosong selama BMKG belum menjawab. */
	let rain = $state.raw<HujanDesa[]>();
	$effect(() => {
		void hujanZona(growing).then((list) => (rain = list));
	});
	const rainTitle = $derived.by(() => {
		if (!growing.some(lokasiLengkap)) return 'Isi lokasi petak dulu';
		if (!rain) return 'Memuat prakiraan hujan…';
		const [first] = rain;
		if (!first) return 'Prakiraan hujan belum bisa dimuat';
		const dry = judulHujan(first.hari) || 'Belum ada prakiraan hujan';
		return barisHujan(rain) || (rain.length > 1 ? `${first.desa}: ${dry}` : dry);
	});
	const others = $derived(plots.filter(({ plot }) => plot.id !== main?.plot.id));
</script>

<svelte:head><title>Beranda | Loratani</title></svelte:head>
<DevicePoll active={hasDevice} bind:now />

<main
	class="flex flex-col gap-4 px-5 pt-1 lg:gap-7 lg:px-0 lg:pt-2"
	data-hold={marks.ready ? undefined : true}
	style:--di-atas={waitingFor ? '3.2rem' : undefined}
>
	<div class="flex flex-col gap-1">
		<h1
			class={[
				'leading-[1.15] font-bold text-balance break-words',
				longest > 19
					? 'text-[min(1.5rem,27px)] lg:text-4xl'
					: longest > 14
						? 'text-[min(1.75rem,30px)] lg:text-5xl'
						: 'text-[min(2rem,36px)] lg:text-5xl'
			]}
		>
			<span class="inline-block max-w-full wrap-anywhere">{sentence.lead}</span>
			<span class={['inline-block', sentence.status && STATUS_LOOKS[sentence.status].ink]}>
				{sentence.accent}.
			</span>
		</h1>
		<!-- Di HP keterangan ini mengalah pada yang harus dilakukan, supaya tombolnya tetap terlihat. -->
		<p class={['break-words text-muted max-lg:text-sm', waitingFor && 'max-lg:hidden']}>
			{seasonSummary(season, data.today)}
		</p>
		{#if waitingFor}<p class="font-semibold">{waitingFor}</p>{/if}
	</div>

	{#if main}
		<section class="flex flex-col gap-2.5" aria-labelledby="tugas">
			<h2 id="tugas" class="text-xl font-bold">Kerjakan hari ini</h2>
			<TaskCard {...main} {season} today={data.today} />
		</section>
	{:else}
		<div class="-mx-5 lg:mx-0 lg:overflow-hidden lg:rounded-3xl lg:bg-stage lg:pb-4 lg:shadow-card">
			<div class="lg:mx-auto lg:max-w-[44rem]">
				<FieldScene {plots} {season} today={data.today} />
			</div>
		</div>
	{/if}

	<section class="flex flex-col gap-2.5 pt-2 lg:pt-0" aria-labelledby="ringkasan">
		<h2 id="ringkasan" class="text-xl font-bold">Kabar lainnya</h2>
		<ul class="rows">
			<li class="held:*:invisible">
				<LinkRow
					href={resolve(`/(app)/(tab)/sawah${openSeason()}`)}
					icon="field"
					tone={tasks.length > 1 ? 'warn' : 'good'}
					title={tasks.length > 1
						? `${tasks.length - 1} petak lain juga perlu dilihat`
						: others.length > 0 && main
							? 'Petak lain tidak ada yang mendesak'
							: 'Lihat petak Anda'}
					note={(tasks.length > 1 ? tasks.slice(1) : others)
						.map(({ plot }) => plot.name)
						.join(', ')}
				/>
			</li>
			{#if growing.length > 0}
				<li>
					<LinkRow
						href={resolve(`/(app)/(tab)/hujan${openSeason()}`)}
						icon="rain"
						title={rainTitle}
						note="Prakiraan dari BMKG"
					/>
				</li>
				<li>
					<LinkRow
						href={resolve(`/(app)/(tab)/alat${openSeason()}`)}
						icon="device"
						tone={devices.tone}
						title={devices.text}
						note={hasDevice ? 'Lihat baterai dan sinyalnya' : 'Alat mengisi angka tanah sendiri'}
					/>
				</li>
			{/if}
		</ul>
	</section>
	{#if main?.task.fromAi}
		<p class="text-sm text-muted">Saran dibuat AI dan bisa keliru. {CAUTION}</p>
	{/if}
</main>
