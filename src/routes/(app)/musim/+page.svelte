<script lang="ts">
	import { resolve } from '$app/paths';
	import Badge from '#lib/components/Badge.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { daysBetween, formatDate } from '#lib/date.ts';
	import { seasonStatus } from '#lib/season.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const LOOKS = {
		berjalan: { label: 'Sedang berjalan', tone: 'good', icon: 'check' },
		mendatang: { label: 'Belum mulai', tone: 'none', icon: 'clock' },
		lewat: { label: 'Sudah lewat', tone: 'none', icon: 'harvest' }
	} as const;
</script>

<svelte:head><title>Musim tanam | Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)/(tab)/sawah')} backLabel="Sawah" title="Musim tanam" tab />

<main class="flex flex-col gap-5 px-5 pt-4 lg:gap-7 lg:px-0 lg:pt-6">
	{#if data.periods.length === 0}
		<p class="card">Belum ada musim tanam. Mulai dengan mengisi tanggal tanam.</p>
	{:else}
		<ul class="grid gap-5 md:grid-cols-2 lg:gap-7">
			{#each data.periods as period (period.id)}
				{@const status = seasonStatus(period, data.today)}
				{@const { label, tone, icon } = LOOKS[status]}
				<li class="flex flex-col gap-3 card">
					<div class="self-start"><Badge {tone} {icon}>{label}</Badge></div>
					<h2 class="text-2xl font-bold break-words">{period.name}</h2>
					{#if status === 'berjalan'}
						<p class="text-lg font-semibold">
							{daysBetween(period.start_date, data.today)} hari setelah tanam
						</p>
					{/if}
					<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
						<dt class="text-muted">Tanam</dt>
						<dd class="font-semibold">{formatDate(period.start_date)}</dd>
						<dt class="text-muted">Perkiraan panen</dt>
						<dd class="font-semibold">{formatDate(period.end_date)}</dd>
					</dl>
					<div class="mt-auto grid grid-cols-2 gap-2.5 pt-1">
						<a
							href={resolve(`/(app)/(tab)/sawah?musim=${period.id}`)}
							class="btn-outline px-2.5"
							aria-label="Lihat petak {period.name}"
						>
							Lihat petak
						</a>
						<a
							href={resolve('/(app)/musim/[id]', { id: period.id })}
							class="btn-outline px-2.5"
							aria-label="Ubah {period.name}"
						>
							Ubah
						</a>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	<a
		href={resolve('/(app)/musim/baru')}
		class={[
			'lg:w-auto lg:self-start lg:px-10',
			data.periods.some((period) => seasonStatus(period, data.today) !== 'lewat')
				? 'btn-outline'
				: 'btn-primary'
		]}
	>
		<Icon name="add" />Mulai musim baru
	</a>
</main>
