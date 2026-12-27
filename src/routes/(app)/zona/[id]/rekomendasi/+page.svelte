<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { CAUTION, freshRecommendations } from '#lib/condition.ts';
	import { formatDate } from '#lib/date.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import { advisedNow } from '#lib/plot.ts';
	import { termNotes } from '#lib/summary.ts';
	import { toast } from '#lib/toast.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
	const LOOKS = {
		terbuka: { label: 'Belum dikerjakan', tone: 'warn' },
		selesai: { label: 'Sudah dilakukan', tone: 'good' },
		tidak_relevan: { label: 'Tidak cocok', tone: 'none' },
		diganti: { label: 'Saran lama, tidak berlaku lagi', tone: 'none' }
	} as const;

	const entries = $derived.by(() => {
		const current = advisedNow(data.conditions);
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
	const TABS = [
		{ id: 'semua', label: 'Semua' },
		{ id: 'terbuka', label: 'Belum' },
		{ id: 'selesai', label: 'Sudah' }
	] as const;
	let tab = $state<(typeof TABS)[number]['id']>('semua');
	const shown = $derived(entries.filter(({ status }) => tab === 'semua' || status === tab));
	let tabs = $state<HTMLElement>();

	/** Tombolnya hilang bersama tandanya, jadi fokus dipindah: ke sarannya, atau ke pilihan di atas. */
	async function unmark(button: HTMLElement, id: string): Promise<void> {
		const card = button.closest('article')!;
		if (!marks.set(id, undefined)) return;
		toast.success('Tanda dibatalkan');
		await tick();
		const next = card.isConnected ? card.querySelector('h2') : tabs?.querySelector('button');
		next?.focus();
	}
</script>

<svelte:head><title>Semua saran {data.zone.name} · Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<PageHeader
	back={resolve('/(app)/zona/[id]', { id: data.zone.id })}
	backLabel={data.zone.name}
	title="Semua saran"
	subtitle="Saran dibuat AI dan bisa keliru. {CAUTION}"
/>

<main class="flex flex-col gap-5 px-5 pt-2 lg:px-0">
	{#if !marks.ready}
		<p class="card">Memuat saran…</p>
	{:else if entries.length === 0}
		<p class="card">Belum ada saran. Catat kondisi petak ini dulu, lalu AI menyusun sarannya.</p>
	{:else}
		<div
			bind:this={tabs}
			class="grid grid-cols-3 gap-2 lg:w-md"
			role="group"
			aria-label="Pilih saran yang tampil"
		>
			{#each TABS as { id, label } (id)}
				<button type="button" aria-pressed={tab === id} onclick={() => (tab = id)} class="toggle">
					{label}
				</button>
			{/each}
		</div>
		<div class="grid gap-5 md:grid-cols-2 md:items-start lg:gap-7">
			{#each shown as { id, condition_id, title, description, date, status, mark } (id)}
				{@const terms = termNotes(description)}
				<article class="flex flex-col gap-2.5 card">
					<div class="self-start">
						<Badge tone={LOOKS[status].tone}>{LOOKS[status].label}</Badge>
					</div>
					<h2 tabindex="-1" class="text-xl leading-snug font-bold break-words outline-none">
						{title}
					</h2>
					<p class="text-sm text-muted">Dari pengukuran {formatDate(date)}</p>
					<p class="break-words whitespace-pre-line">{description}</p>
					{#if terms}<p class="text-sm text-muted">{terms}</p>{/if}
					{#if mark?.reason}
						<p class="rounded-2xl bg-canvas px-4 py-3 break-words">
							Alasan Anda: {mark.reason}{mark.note ? `. ${mark.note}` : ''}
						</p>
					{/if}
					<div class="flex flex-wrap gap-x-6 gap-y-2">
						<a
							href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
								id: data.zone.id,
								catatan: condition_id
							})}
							class="link"
						>
							Lihat catatannya
						</a>
						{#if mark}
							<button
								type="button"
								class="link"
								onclick={({ currentTarget }) => unmark(currentTarget, id)}
							>
								Batalkan tanda
							</button>
						{/if}
					</div>
				</article>
			{:else}
				<p class="card">Tidak ada saran di bagian ini.</p>
			{/each}
		</div>
		<p class="text-sm text-muted">
			Tanda “Sudah dilakukan” dan “Tidak cocok” tersimpan di HP ini saja.
		</p>
	{/if}
</main>
