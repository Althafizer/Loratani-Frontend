<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatShort } from '#lib/date.ts';
	import { REASONS, type Mark, type Marks } from '#lib/marks.svelte.ts';
	import type { Recommendation, Zone } from '#lib/types.ts';
	import { toast } from '#lib/toast.svelte.ts';
	import Alert from './Alert.svelte';
	import Dialog from './Dialog.svelte';

	let {
		items,
		date,
		zone,
		marks
	}: { items: Recommendation[]; date: string; zone: Zone; marks: Marks } = $props();

	const open = $derived(items.filter(({ id }) => !marks.get(id)));
	let selected = $state.raw<Recommendation>();
	let asking = $state(false);
	let done = $state(false);
	let savedAt = $state('');
	let blocked = $state(false);

	function save(item: Recommendation, mark: Omit<Mark, 'at'>): boolean {
		const at = new Date();
		blocked = !marks.set(item.id, { ...mark, at: at.toISOString() });
		savedAt = at.toLocaleString('id-ID', {
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
		return !blocked;
	}
	function markDone(item: Recommendation): void {
		selected = item;
		done = save(item, { status: 'selesai' });
	}
	function sendReason(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const saved = save(selected!, {
			status: 'tidak_relevan',
			reason: data.get('reason') as string,
			note: (data.get('note') as string).trim()
		});
		asking = false;
		if (saved) toast.success('Ditandai tidak relevan');
	}
</script>

{#if blocked}
	<Alert>Browser menolak menyimpan tanda ini. Keluar dari mode penyamaran, lalu coba lagi.</Alert>
{/if}
{#if !marks.ready}
	<p class="card text-muted">Memuat rekomendasi…</p>
{:else}
	{#each open as item, i (item.id)}
		<article class="card">
			<details open={i === 0} class="group">
				<summary
					class="flex cursor-pointer list-none flex-col gap-3 [&::-webkit-details-marker]:hidden"
				>
					<span
						class="self-start rounded-lg bg-forest px-2.5 py-1 text-[13px] font-bold tracking-wide text-sun"
					>
						REKOMENDASI AI
					</span>
					<span class="flex items-start justify-between gap-3">
						<h2 class="min-w-0 text-[22px] leading-tight font-bold break-words">{item.title}</h2>
						<svg
							width="24"
							height="24"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
							class="mt-0.5 shrink-0 group-open:rotate-180"
							aria-hidden="true"
						>
							<path d="m6 9 6 6 6-6" />
						</svg>
					</span>
				</summary>
				<div class="mt-3 flex flex-col gap-3">
					<p class="break-words whitespace-pre-line">{item.description}</p>
					<p class="text-sm text-muted">Dari pengukuran {formatShort(date)}</p>
					<button type="button" class="btn-primary" onclick={() => markDone(item)}>
						Sudah dilakukan
					</button>
					<button
						type="button"
						class="btn-outline"
						onclick={() => {
							selected = item;
							asking = true;
						}}
					>
						Tidak relevan
					</button>
				</div>
			</details>
		</article>
	{:else}
		{#if items.length > 0}
			<p class="card text-muted">Semua rekomendasi sudah Anda tandai.</p>
		{/if}
	{/each}
	{#if open.length > 0}
		<p class="text-[13px] text-muted">
			Saran ini dibuat AI dan bisa keliru. Untuk takaran pupuk, tanyakan juga ke penyuluh pertanian.
		</p>
	{/if}
{/if}

<Dialog bind:open={asking} label="Kenapa tidak relevan?" sheet>
	<form class="flex flex-col gap-4" onsubmit={sendReason}>
		<div>
			<h2 class="text-2xl font-bold">Kenapa tidak relevan?</h2>
			<p class="text-[15px] break-words text-muted">{selected?.title} · {zone.name}</p>
		</div>
		<div class="flex flex-col gap-2.5">
			{#each REASONS as reason (reason)}
				<label
					class="flex min-h-14 items-center gap-3 rounded-[14px] border-2 border-line px-4 has-checked:border-forest has-checked:bg-selected has-checked:font-semibold"
				>
					<input
						type="radio"
						name="reason"
						value={reason}
						required
						class="size-[22px] accent-forest"
					/>{reason}
				</label>
			{/each}
		</div>
		<label class="flex flex-col gap-1.5 text-[15px] font-semibold">
			Catatan (boleh kosong)
			<textarea
				name="note"
				rows="2"
				maxlength="300"
				placeholder="Contoh: sudah ditabur kemarin sore"
				class="rounded-[14px] border-2 border-line-strong px-3.5 py-3 text-base font-normal"
			></textarea>
		</label>
		<button class="btn-primary">Kirim</button>
		<button
			type="button"
			class="min-h-11 font-semibold text-muted"
			onclick={() => (asking = false)}
		>
			Batal
		</button>
	</form>
</Dialog>

<Dialog bind:open={done} label="Tindakan tercatat">
	<div class="flex flex-col items-center gap-4 text-center">
		<div class="flex size-24 items-center justify-center rounded-[28px] bg-forest text-sun">
			<svg
				width="52"
				height="52"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="m5 12 5 5L20 7" />
			</svg>
		</div>
		<h2 class="text-[26px] leading-tight font-bold">Tindakan tercatat</h2>
		<p class="max-w-full break-words text-muted">
			“{selected?.title}” di {zone.name} ditandai sudah dilakukan pada {savedAt}.
		</p>
		<p class="text-sm text-muted">Tanda ini tersimpan di browser perangkat ini.</p>
		<button type="button" class="btn-primary" onclick={() => (done = false)}>Tutup</button>
		<a
			href={resolve('/(app)/zona/[id]/rekomendasi', { id: zone.id })}
			class="btn-outline"
			onclick={() => (done = false)}
		>
			Lihat riwayat
		</a>
	</div>
</Dialog>
