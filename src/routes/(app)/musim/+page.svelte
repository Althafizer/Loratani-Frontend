<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { formatDate } from '#lib/date.ts';
	import { seasonStatus } from '#lib/season.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const badges = {
		berjalan: ['Sedang berjalan', 'bg-good-soft text-good'],
		mendatang: ['Akan datang', 'bg-warn-soft text-warn'],
		lewat: ['Sudah lewat', 'bg-divider text-muted']
	};
</script>

<svelte:head><title>Musim tanam · Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)')} backLabel="Beranda" title="Musim tanam" />

<main class="flex flex-col gap-4 p-5">
	{#each data.periods as period (period.id)}
		{@const [label, color] = badges[seasonStatus(period, data.today)]}
		<article class="flex flex-col gap-3 card">
			<span class={['self-start rounded-lg px-2.5 py-1 text-sm font-bold', color]}>{label}</span>
			<h2 class="text-xl font-bold break-words">{period.name}</h2>
			<p class="text-[15px] text-muted">
				Tanam {formatDate(period.start_date)}<br />Perkiraan panen {formatDate(period.end_date)}
			</p>
			<div class="grid grid-cols-2 gap-2.5">
				<a
					href={resolve(`/(app)?musim=${period.id}`)}
					class="btn-outline"
					aria-label="Lihat zona {period.name}"
				>
					Lihat zona
				</a>
				<a
					href={resolve('/(app)/musim/[id]', { id: period.id })}
					class="btn-outline"
					aria-label="Ubah {period.name}"
				>
					Ubah
				</a>
			</div>
		</article>
	{:else}
		<p class="card text-muted">Belum ada musim tanam.</p>
	{/each}
	<a href={resolve('/(app)/musim/baru')} class="btn-primary">Mulai musim tanam baru</a>
</main>
