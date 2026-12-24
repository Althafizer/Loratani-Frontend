<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { advisedCondition, freshRecommendations } from '#lib/condition.ts';
	import { formatShort } from '#lib/date.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
	const badges = {
		terbuka: ['Perlu dikerjakan', 'bg-warn-soft text-warn'],
		selesai: ['Sudah dilakukan', 'bg-good-soft text-good'],
		tidak_relevan: ['Tidak relevan', 'bg-warn-soft text-warn'],
		diganti: ['Diganti', 'bg-divider text-muted']
	} as const;

	const entries = $derived.by(() => {
		const current = advisedCondition(data.conditions);
		const open = new Set(current && freshRecommendations(current).map(({ id }) => id));
		return data.conditions.flatMap((condition) =>
			condition.recommendations
				.toSorted((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
				.map((item) => {
					const mark = marks.get(item.id);
					const status = mark?.status ?? (open.has(item.id) ? 'terbuka' : 'diganti');
					return { ...item, date: condition.input_date, mark, status } as const;
				})
		);
	});
	const tabs = $derived([
		{ id: 'terbuka', label: 'Terbuka' },
		{ id: 'selesai', label: 'Selesai' },
		{ id: 'semua', label: 'Semua' }
	] as const);
	let tab = $state<'terbuka' | 'selesai' | 'semua'>('semua');
	const shown = $derived(entries.filter(({ status }) => tab === 'semua' || status === tab));
	const openCount = $derived(entries.filter(({ status }) => status === 'terbuka').length);
</script>

<svelte:head><title>Rekomendasi {data.zone.name} · Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<PageHeader
	back={resolve('/(app)/zona/[id]', { id: data.zone.id })}
	backLabel={data.zone.name}
	title="Rekomendasi"
	subtitle={data.zone.name}
/>

<main class="flex flex-col gap-3.5 p-5">
	<div
		class="grid grid-cols-3 gap-1 rounded-[14px] bg-divider p-1"
		role="group"
		aria-label="Saring rekomendasi"
	>
		{#each tabs as { id, label } (id)}
			<button
				type="button"
				aria-pressed={tab === id}
				onclick={() => (tab = id)}
				class="h-11 rounded-[11px] text-[15px] text-muted aria-pressed:bg-white aria-pressed:font-bold aria-pressed:text-ink"
			>
				{label}{id === 'terbuka' && marks.ready ? ` · ${openCount}` : ''}
			</button>
		{/each}
	</div>

	{#if !marks.ready}
		<p class="card text-muted">Memuat rekomendasi…</p>
	{:else}
		{#each shown as { id, condition_id, title, description, date, status, mark } (id)}
			{@const [badge, color] = badges[status]}
			<article
				class={['flex flex-col gap-2.5 card', status === 'terbuka' && 'border-2 border-sun']}
			>
				<div class="flex items-center justify-between gap-3">
					<span class={['rounded-lg px-2.5 py-1 text-[13px] font-bold', color]}>{badge}</span>
					<span class="text-sm text-muted">Data {formatShort(date)}</span>
				</div>
				<details>
					<summary class="cursor-pointer text-[17px] font-bold break-words">{title}</summary>
					<p class="mt-2 text-[15px] break-words whitespace-pre-line text-muted">{description}</p>
				</details>
				{#if mark?.reason}
					<p class="text-sm break-words text-muted">
						“{mark.reason}”{mark.note ? ` · ${mark.note}` : ''}
					</p>
				{/if}
				<div class="flex flex-wrap gap-x-5">
					<a
						href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
							id: data.zone.id,
							catatan: condition_id
						})}
						class="flex min-h-11 items-center text-[15px] font-semibold underline"
					>
						Lihat catatan
					</a>
					{#if mark}
						<button
							type="button"
							class="min-h-11 text-[15px] font-semibold underline"
							onclick={() => marks.set(id, undefined)}
						>
							Batalkan tanda
						</button>
					{/if}
				</div>
			</article>
		{:else}
			<p class="card text-muted">
				{entries.length === 0
					? 'Belum ada rekomendasi. Catat kondisi tanaman untuk memintanya.'
					: 'Tidak ada rekomendasi di bagian ini.'}
			</p>
		{/each}
	{/if}
	<p class="text-[13px] text-muted">
		Tanda selesai dan tidak relevan tersimpan di browser perangkat ini, belum di server.
	</p>
</main>
