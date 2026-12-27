<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AiState from '#lib/components/AiState.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LinkRow from '#lib/components/LinkRow.svelte';
	import Recommendations from '#lib/components/Recommendations.svelte';
	import { CAUTION, freshRecommendations } from '#lib/condition.ts';
	import { formatDate } from '#lib/date.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import {
		advisedNow,
		assess,
		byUrgency,
		canRecord,
		isStale,
		measuredNote,
		STATUS_LABELS
	} from '#lib/plot.ts';
	import { termNotes } from '#lib/summary.ts';
	import { toast } from '#lib/toast.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const season = $derived(data.season!);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);

	/** Pilihannya ada di alamat, jadi tidak hilang saat halaman dimuat ulang atau ditinggal sebentar. */
	const chosen = $derived(data.plots.find(({ id }) => id === page.url.searchParams.get('petak')));
	const past = $derived(page.url.searchParams.get('lihat') === 'lama');
	function view(petak: string | undefined, lama: boolean) {
		const musim = page.url.searchParams.get('musim');
		const query = new URLSearchParams({
			...(musim && { musim }),
			...(petak && { petak }),
			...(lama && { lihat: 'lama' })
		});
		return resolve(`/(app)/(tab)/saran?${query.toString()}`);
	}

	const plots = $derived(
		byUrgency(
			(chosen ? [chosen] : data.plots).map((plot) => {
				const advised = advisedNow(plot.conditions);
				const items = advised ? freshRecommendations(advised) : [];
				return {
					...assess(plot, season, data.today, (id) => marks.get(id)?.status),
					advised,
					items,
					open: items.filter(({ id }) => !marks.get(id))
				};
			})
		)
	);
	/** Sesudah panen saran tidak lagi menjadi tugas; isinya tetap ada di saran lama. */
	const growing = $derived(plots.filter(({ plot }) => !plot.harvest_date));
	const advisable = $derived(growing.filter(({ plot }) => plot.conditions.length > 0));
	const unmeasured = $derived(
		growing.filter(({ plot }) => !plot.conditions.length && canRecord(plot, season, data.today))
	);
	const openCount = $derived(growing.reduce((sum, { open }) => sum + open.length, 0));
	/** Tombol kuning hanya satu: saran pertama yang belum ditandai. */
	const first = $derived(advisable.find(({ open }) => open.length > 0)?.plot.id);

	const LOOKS = {
		selesai: { label: 'Sudah dilakukan', tone: 'good' },
		tidak_relevan: { label: 'Tidak cocok', tone: 'none' },
		diganti: { label: 'Tidak berlaku lagi', tone: 'none' }
	} as const;
	const old = $derived(
		plots
			.flatMap(({ plot, open }) =>
				plot.conditions.flatMap((condition) =>
					condition.recommendations.map((item) => ({
						...item,
						plot,
						date: condition.input_date,
						open
					}))
				)
			)
			.filter(({ id, plot, open }) => plot.harvest_date || !open.some((item) => item.id === id))
			.map((item) => {
				const mark = marks.get(item.id);
				return { ...item, mark, look: LOOKS[mark?.status ?? 'diganti'] };
			})
			.sort((a, b) => b.date.localeCompare(a.date) || a.created_at.localeCompare(b.created_at))
	);
	let tabs: HTMLElement;

	/** Sarannya pindah ke daftar lain bersama tombolnya, jadi fokus dipindah ke pilihan di atas. */
	async function unmark(id: string): Promise<void> {
		if (!marks.set(id, undefined)) return;
		toast.success('Tanda dibatalkan');
		await tick();
		tabs.querySelector<HTMLElement>('[aria-current]')?.focus();
	}
</script>

<svelte:head><title>Saran | Loratani</title></svelte:head>

<main
	data-hold={marks.ready ? undefined : true}
	class="flex flex-col gap-5 px-5 pt-1 lg:gap-7 lg:px-0"
>
	<div>
		<h1 class="text-3xl font-bold break-words lg:text-4xl">
			{chosen ? `Saran untuk ${chosen.name}` : 'Saran'}
		</h1>
		<p class="text-muted">Dibuat AI dan bisa keliru. {CAUTION}</p>
	</div>

	<!-- eslint-disable svelte/no-navigation-without-resolve -- view() memakai resolve() -->
	<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
		<nav
			bind:this={tabs}
			aria-label="Saran yang tampil"
			class="grid w-full grid-cols-2 gap-2 sm:w-md"
			data-sveltekit-replacestate
			data-sveltekit-reset="false"
		>
			<a href={view(chosen?.id, false)} aria-current={past ? undefined : 'true'} class="toggle">
				<span>
					Perlu dikerjakan
					{#if marks.ready && openCount > 0}<span class="whitespace-nowrap">
							({openCount})
						</span>{/if}
				</span>
			</a>
			<a href={view(chosen?.id, true)} aria-current={past ? 'true' : undefined} class="toggle">
				Saran lama
			</a>
		</nav>
		{#if chosen}
			<a href={view(undefined, past)} data-sveltekit-replacestate class="link">
				Lihat saran semua petak
			</a>
		{/if}
	</div>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->

	{#if past}
		{#if !marks.ready}
			<p class="card">Memuat saran…</p>
		{:else}
			<div class="grid gap-5 md:grid-cols-2 lg:gap-7">
				{#each old as { id, condition_id, title, description, plot, date, look, mark } (id)}
					{@const terms = termNotes(description)}
					<article class="flex flex-col gap-2.5 card">
						<div>
							<h2 class="text-xl leading-snug font-bold break-words">{title}</h2>
							<p class="pt-1 text-sm break-words text-muted">
								{plot.name}, dari pengukuran {formatDate(date)}
							</p>
						</div>
						<div class="self-start"><Badge tone={look.tone}>{look.label}</Badge></div>
						<p class="break-words whitespace-pre-line">{description}</p>
						{#if terms}<p class="text-sm text-muted">{terms}</p>{/if}
						{#if mark?.reason}
							<p class="rounded-2xl bg-canvas px-4 py-3 break-words">
								Alasan Anda: {mark.reason}{mark.note ? `. ${mark.note}` : ''}
							</p>
						{/if}
						<div class="mt-auto flex flex-wrap gap-x-6">
							<a
								href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
									id: plot.id,
									catatan: condition_id
								})}
								class="link"
							>
								Lihat catatannya
							</a>
							{#if mark}
								<button type="button" class="link" onclick={() => unmark(id)}>
									Batalkan tanda
								</button>
							{/if}
						</div>
					</article>
				{:else}
					<p class="card md:col-span-2">
						Belum ada saran lama. Saran yang sudah Anda tandai akan pindah ke sini.
					</p>
				{/each}
			</div>
			{#if old.some(({ mark }) => mark)}
				<p class="text-sm text-muted">
					Tanda “Sudah dilakukan” dan “Tidak cocok” tersimpan di HP ini saja.
				</p>
			{/if}
		{/if}
	{:else}
		{#each advisable as { plot, status, advised, items } (plot.id)}
			{@const latest = plot.conditions[0]}
			{@const look = STATUS_LOOKS[status]}
			<section
				class="flex flex-col gap-3 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8"
				aria-labelledby="petak-{plot.id}"
			>
				<div>
					<div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 lg:flex-col lg:items-start">
						<h2 id="petak-{plot.id}" class="text-2xl font-bold break-words">{plot.name}</h2>
						<Badge tone={look.tone} icon={look.icon}>{STATUS_LABELS[status]}</Badge>
					</div>
					<p class="pt-1 text-muted">{measuredNote(plot, data.today)}</p>
					{#if isStale(latest, data.today)}
						<a
							href={resolve('/(app)/zona/[id]/catat', { id: plot.id })}
							class="link gap-2 text-warn"
						>
							<Icon name="clock" class="size-5" />Ukur lagi dulu, keadaannya mungkin berubah
						</a>
					{/if}
				</div>
				<!-- Satu saran memenuhi barisnya; dua atau lebih berdampingan bila muat. -->
				<div
					class="flex flex-wrap gap-4 lg:gap-6 [&_article]:flex-[1_1_18rem] [&>section]:flex-[1_1_18rem]"
				>
					<AiState condition={latest} harvested={false} primary={!first} />
					{#if advised}
						<Recommendations
							{items}
							date={advised.input_date}
							zone={plot}
							{marks}
							primary={plot.id === first}
						/>
					{/if}
				</div>
			</section>
		{/each}
		{#if unmeasured.length > 0}
			<section class="flex flex-col gap-2.5" aria-labelledby="belum">
				<h2 id="belum" class="text-xl font-bold">Belum bisa diberi saran</h2>
				<ul class="rows">
					{#each unmeasured as { plot } (plot.id)}
						<li>
							<LinkRow
								href={resolve('/(app)/zona/[id]/catat', { id: plot.id })}
								icon="edit"
								title={plot.name}
								note="Catat kondisinya dulu, lalu AI menyusun saran"
							/>
						</li>
					{/each}
				</ul>
			</section>
		{:else if advisable.length === 0}
			<p class="card">
				{growing.length === 0
					? 'Sudah dipanen, jadi tidak ada saran yang perlu dikerjakan.'
					: 'Saran disusun dari catatan kondisi, yang bisa diisi mulai hari tanam.'}
			</p>
		{/if}
	{/if}
</main>
