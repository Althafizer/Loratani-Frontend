<script lang="ts">
	import { resolve } from '$app/paths';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import DeviceRow from '#lib/components/DeviceRow.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import FieldScene from '#lib/components/FieldScene.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import PlotBlock from '#lib/components/PlotBlock.svelte';
	import PlotRow from '#lib/components/PlotRow.svelte';
	import PrakiraanHujan from '#lib/components/PrakiraanHujan.svelte';
	import TaskCard from '#lib/components/TaskCard.svelte';
	import TextSize from '#lib/components/TextSize.svelte';
	import { CAUTION } from '#lib/condition.ts';
	import { barisHujan, lokasiLengkap, type HujanDesa } from '#lib/cuaca.ts';
	import { daysBetween, formatDay } from '#lib/date.ts';
	import { lampOf, urgentProblem } from '#lib/device.ts';
	import { box } from '#lib/iso.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import type { PlotLook } from '#lib/paddy.ts';
	import { byRank, farmSentence, plotStatus, taskOf, waitingNote } from '#lib/plot.ts';
	import { seasonStatus, seasonSummary } from '#lib/season.ts';
	import { SAWAH_3D } from '#lib/sawah3d.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const season = $derived(data.season);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);

	const plots = $derived(
		data.zones.map((plot) => ({
			plot,
			status: plotStatus(plot, data.today),
			lamp: lampOf(plot.devices),
			// Tanda di browser baru terbaca setelah halaman hidup; sampai itu tugasnya ditahan (`held`).
			task: season && taskOf(plot, season, data.today, (id) => marks.get(id) !== undefined),
			waiting: waitingNote(plot, (id) => marks.get(id)?.status)
		}))
	);
	const tasks = $derived(byRank(plots));
	const main = $derived(tasks.at(0));
	const lists = $derived(
		[
			{ title: 'Masih bermasalah', items: plots.filter(({ task, waiting }) => !task && waiting) },
			{ title: 'Sesudah itu', items: tasks.slice(1) },
			{
				title: main ? 'Petak lain' : 'Petak Anda',
				items: plots.filter(({ task, waiting }) => !task && !waiting)
			}
		].filter(({ items }) => items.length > 0)
	);
	const sentence = $derived(farmSentence(plots));
	/** Kata terpanjang yang tidak dipecah; makin panjang, hurufnya makin kecil supaya tetap dua baris. */
	const longest = $derived(Math.max(sentence.lead.length, sentence.accent.length));
	/** Ditulis di bawah kalimat besar hanya bila semua petak yang ditunggu menunggu hal yang sama. */
	const waitingFor = $derived.by(() => {
		const bad = plots.filter(({ status }) => status === 'asam' || status === 'basa');
		const notes = new Set(bad.map(({ waiting }) => waiting));
		return notes.size === 1 ? [...notes][0] : undefined;
	});
	const growing = $derived(data.zones.filter(({ harvest_date }) => !harvest_date));
	let hujan = $state('');
	const setHujan = (daftar: HujanDesa[]) => (hujan = barisHujan(daftar));
	let now = $derived(data.now);
	/** Alat yang bermasalah di atas. */
	const devices = $derived(
		data.zones
			.flatMap((zone) => (zone.devices ?? []).map((device) => ({ zone, device })))
			.toSorted((a, b) => Number(!urgentProblem(a.device)) - Number(!urgentProblem(b.device)))
	);
	let sizing = $state(false);
	const EXAMPLE: PlotLook = {
		growth: { stage: 'vegetatif', days: 16, height: 0.44, gold: 0 },
		leaf: '#5F8F32',
		problem: false
	};
</script>

{#snippet start(
	lead: string,
	text: string,
	steps: string[],
	button: { href: string; label: string }
)}
	<h1 class="text-[2rem] leading-[1.15] font-bold lg:text-5xl">{lead}</h1>
	<section
		class="overflow-hidden rounded-3xl bg-white shadow-card lg:grid lg:grid-cols-2 lg:items-center"
	>
		<PlotBlock ring={box(0, 0, 1, 1.3)} look={EXAMPLE} tool="buku" />
		<div class="flex flex-col gap-4 p-5 lg:p-8">
			<p>{text}</p>
			<ol class="flex list-inside list-decimal flex-col gap-1.5 font-semibold marker:font-bold">
				{#each steps as step (step)}<li>{step}</li>{/each}
			</ol>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- sudah lewat resolve() -->
			<a href={button.href} class="btn-primary">{button.label}</a>
		</div>
	</section>
{/snippet}

<svelte:head><title>Beranda · Loratani</title></svelte:head>
<DevicePoll active={devices.length > 0} bind:now />

<header class="@container px-5 pt-2 lg:px-0 lg:pt-7">
	<div class="flex items-center justify-between gap-3">
		<span class="flex items-center gap-2.5 text-xl font-bold lg:hidden">
			<Logo />
		</span>
		<span class="hidden text-muted lg:block">{formatDay(data.today)}</span>
		<button
			type="button"
			class="flex min-h-13 items-center gap-2 rounded-2xl px-2.5 text-sm font-semibold text-forest hover:bg-selected"
			onclick={() => (sizing = true)}
		>
			<Icon name="text" />Ukuran huruf
		</button>
	</div>
</header>

<Dialog bind:open={sizing} label="Ukuran huruf" sheet>
	<div class="flex flex-col gap-4">
		<h2 class="text-2xl font-bold">Ukuran huruf</h2>
		<p>Pilih yang paling enak dibaca. HP ini akan mengingatnya.</p>
		<TextSize />
		<button type="button" class="btn-primary" onclick={() => (sizing = false)}>Selesai</button>
	</div>
</Dialog>

<main
	class="flex flex-col gap-4 px-5 pt-1 lg:gap-6 lg:px-0 lg:pt-2"
	data-hold={marks.ready ? undefined : true}
	style:--di-atas={waitingFor ? '3.2rem' : undefined}
>
	{#if !season}
		{@render start(
			'Mulai dari tanggal tanam.',
			'Loratani menghitung umur padi dari hari tanam, lalu membantu Anda memantau tiap petak.',
			['Isi tanggal tanam', 'Tandai petak di peta', 'Catat hasil ukur tanah'],
			{ href: resolve('/(app)/musim/baru'), label: 'Mulai musim tanam' }
		)}
	{:else if plots.length === 0}
		{@render start(
			'Sekarang tandai petak sawah Anda.',
			`${season.name} belum punya petak. Cukup ketuk sudut-sudut petak Anda di peta.`,
			['Tandai petak di peta', 'Catat hasil ukur tanah'],
			{ href: resolve(`/(app)/zona/baru?musim=${season.id}`), label: 'Tambah petak' }
		)}
	{:else}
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
			<p class={['text-sm break-words text-muted lg:text-base', waitingFor && 'max-lg:hidden']}>
				{season.name} ·
				{seasonStatus(season, data.today) === 'berjalan'
					? `${daysBetween(season.start_date, data.today)} hari setelah tanam`
					: seasonSummary(season, data.today)}
			</p>
			{#if waitingFor}<p class="font-semibold">{waitingFor}</p>{/if}
			{#if growing.some(lokasiLengkap)}
				<!-- Tempatnya sudah ada sebelum BMKG menjawab, supaya tombol di bawahnya tidak bergeser. -->
				<div class="-mb-2 min-h-[1lh] text-[min(0.9375rem,18.5px)] lg:text-base">
					{#if hujan}
						<a
							href="#judul-hujan"
							class="-my-4 flex w-fit items-center gap-1.5 py-4 font-semibold text-forest underline underline-offset-4"
						>
							<Icon name="rain" class="size-5" />{hujan}
						</a>
					{/if}
				</div>
			{/if}
		</div>

		{#if main}
			<section class="@container flex flex-col gap-2.5" aria-labelledby="tugas">
				<div class="flex items-baseline justify-between gap-x-3">
					<h2 id="tugas" class="text-xl font-bold">Kerjakan hari ini</h2>
					<!-- Tanpa tempat di samping judul, tanggalnya mengalah supaya tidak menambah baris. -->
					<span class="hidden text-sm text-muted lg:hidden! @min-[19rem]:block">
						{formatDay(data.today)}
					</span>
				</div>
				<TaskCard {...main} {season} today={data.today} />
			</section>
		{/if}

		<div
			class="flex flex-col gap-6 pt-2 lg:gap-7 xl:grid xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
		>
			<!--
				Urutannya mengikuti laptop, tempat tombol Tab dipakai; di HP prakiraan hujan naik ke atas.
				Di laptop daftarnya mendatar, supaya tidak menyisakan kolom kosong berapa pun petaknya.
			-->
			{#each lists as { title, items } (title)}
				<section class="flex flex-col gap-2.5 lg:col-span-2">
					<h2 class="text-xl font-bold">{title}</h2>
					<ul
						class="overflow-hidden card p-0! max-lg:divide-y max-lg:divide-divider lg:grid lg:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] lg:p-1!"
					>
						{#each items as item (item.plot.id)}
							<li><PlotRow {...item} today={data.today} /></li>
						{/each}
					</ul>
				</section>
			{/each}
			{#if devices.length > 0}
				<section class="flex flex-col gap-2.5 lg:col-span-2">
					<h2 class="text-xl font-bold">
						Alat di sawah
						{#if devices.some(({ device }) => device.simulated)}
							<span class="text-base font-normal text-muted">· data simulasi</span>
						{/if}
					</h2>
					<ul
						class="overflow-hidden card p-0! max-lg:divide-y max-lg:divide-divider lg:grid lg:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] lg:p-1!"
					>
						{#each devices as { zone, device } (device.id)}
							<li><DeviceRow {device} {zone} {now} /></li>
						{/each}
					</ul>
				</section>
			{/if}
			<section
				class={[
					'flex flex-col gap-2.5',
					!main && 'max-lg:order-first',
					growing.length === 0 &&
						'lg:col-span-2 lg:[&>div>*]:mx-auto lg:[&>div>*]:w-full lg:[&>div>*]:max-w-[44rem]'
				]}
				aria-labelledby="sawah"
			>
				<h2 id="sawah" class="text-xl font-bold">Sawah Anda</h2>
				<div
					class="-mx-5 overflow-hidden lg:mx-0 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:rounded-3xl lg:bg-stage lg:pb-4 lg:shadow-card"
				>
					<FieldScene {plots} {season} today={data.today} />
					<div class="px-5 pt-4 lg:px-6">
						<a href={SAWAH_3D} rel="external" class="btn-outline">
							<Icon name="cube" />Lihat simulasi sawah 3D
						</a>
					</div>
				</div>
			</section>
			{#if growing.length > 0}
				<div class="max-lg:order-first">
					<PrakiraanHujan zones={growing} onprakiraan={setHujan} />
				</div>
			{/if}
		</div>

		<div class="flex flex-col gap-5 pt-2 lg:flex-row-reverse lg:items-center lg:gap-8">
			<a
				href={resolve(`/(app)/zona/baru?musim=${season.id}`)}
				class="btn-outline lg:ml-auto lg:w-auto lg:shrink-0 lg:px-8"
			>
				<Icon name="add" />Tambah petak
			</a>
			{#if tasks.some(({ task }) => task.fromAi)}
				<p class="text-sm text-muted lg:max-w-2xl">
					Saran dibuat AI dan bisa keliru. {CAUTION}
				</p>
			{/if}
		</div>
	{/if}
</main>
