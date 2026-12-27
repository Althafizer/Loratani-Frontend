<script lang="ts">
	import { tick } from 'svelte';
	import { CAUTION } from '#lib/condition.ts';
	import { formatShort } from '#lib/date.ts';
	import { REASONS, type Mark, type Marks } from '#lib/marks.svelte.ts';
	import { markedNote } from '#lib/plot.ts';
	import { termNotes } from '#lib/summary.ts';
	import type { Recommendation, Zone } from '#lib/types.ts';
	import { toast } from '#lib/toast.svelte.ts';
	import Alert from './Alert.svelte';
	import Dialog from './Dialog.svelte';
	import Icon from './Icon.svelte';

	let {
		items,
		date,
		zone,
		marks,
		primary = true
	}: {
		items: Recommendation[];
		date: string;
		zone: Zone;
		marks: Marks;
		/** Tombol kuning di saran pertama; matikan bila halaman sudah punya tombol utama lain. */
		primary?: boolean;
	} = $props();

	const open = $derived(items.filter(({ id }) => !marks.get(id)));
	let selected = $state.raw<Recommendation>();
	let asking = $state(false);
	let done = $state(false);
	let savedAt = $state('');
	let blocked = $state(false);
	let list: HTMLElement;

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
	function saveReason(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const saved = save(selected!, {
			status: 'tidak_relevan',
			reason: data.get('reason') as string,
			note: (data.get('note') as string).trim()
		});
		asking = false;
		if (saved) toast.success('Ditandai tidak cocok');
	}
	function undo(): void {
		if (marks.set(selected!.id, undefined)) toast.success('Dibatalkan. Sarannya muncul lagi.');
		done = false;
	}
	/** Tombol yang membuka dialog ikut hilang bersama sarannya, jadi fokus dipindah ke yang tersisa. */
	async function refocus(): Promise<void> {
		await tick();
		if (document.activeElement !== document.body) return;
		list.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
	}
</script>

{#if blocked}
	<Alert>Browser menolak menyimpan tanda ini. Keluar dari mode penyamaran, lalu coba lagi.</Alert>
{/if}
<div bind:this={list} class="contents">
	{#each open as item, i (item.id)}
		{@const terms = termNotes(item.description)}
		<article class="relative flex flex-col gap-3 card held:*:invisible">
			<p class="absolute inset-0 hidden place-items-center font-semibold held:visible! held:grid">
				Memuat saran…
			</p>
			<p class="text-sm font-semibold text-muted">
				Saran AI · dari pengukuran {formatShort(date)}
			</p>
			<h2 tabindex="-1" class="text-2xl leading-tight font-bold break-words outline-none">
				{item.title}
			</h2>
			<p class="break-words whitespace-pre-line">{item.description}</p>
			{#if terms}<p class="text-sm text-muted">{terms}</p>{/if}
			{#if i === 0}
				<p class="text-sm text-muted">Saran AI bisa keliru. {CAUTION}</p>
			{/if}
			<div class="flex flex-col gap-3 pt-1 sm:flex-row md:flex-col xl:flex-row">
				<button
					type="button"
					class={primary && i === 0 ? 'btn-primary' : 'btn-outline'}
					onclick={() => markDone(item)}
				>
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
					Tidak cocok
				</button>
			</div>
		</article>
	{:else}
		{#if items.length > 0}
			<p
				tabindex="-1"
				class="flex items-center gap-3 rounded-3xl bg-selected p-5 font-semibold text-forest outline-none"
			>
				<Icon name="clock" />{markedNote(items.map(({ id }) => marks.get(id)?.status))}
			</p>
		{/if}
	{/each}
</div>

<Dialog bind:open={asking} label="Kenapa tidak cocok?" sheet onclosed={refocus}>
	<form class="flex flex-col gap-4" onsubmit={saveReason}>
		<div>
			<h2 class="text-2xl font-bold">Kenapa tidak cocok?</h2>
			<p class="text-sm break-words text-muted">{selected?.title} · {zone.name}</p>
		</div>
		<div class="flex flex-col gap-2.5">
			{#each REASONS as reason (reason)}
				<label class="choice">
					<input type="radio" name="reason" value={reason} required />{reason}
				</label>
			{/each}
		</div>
		<label class="flex flex-col gap-1.5 font-semibold">
			Catatan (boleh kosong)
			<textarea
				name="note"
				rows="2"
				maxlength="300"
				placeholder="Contoh: sudah ditabur kemarin sore"
				class="rounded-2xl border-2 border-control px-4 py-3 text-base font-normal"></textarea>
		</label>
		<p class="text-sm text-muted">
			Alasan ini hanya tersimpan di HP ini, tidak dikirim ke siapa pun.
		</p>
		<button class="btn-primary">Simpan</button>
		<button type="button" class="btn-plain" onclick={() => (asking = false)}>Batal</button>
	</form>
</Dialog>

<Dialog bind:open={done} label="Tindakan tercatat" onclosed={refocus}>
	<div class="flex flex-col items-center gap-4 text-center">
		<div class="flex size-20 items-center justify-center rounded-3xl bg-forest text-sun">
			<Icon name="check" class="size-11" />
		</div>
		<h2 class="text-2xl font-bold">Tindakan tercatat</h2>
		<p class="max-w-full break-words text-muted">
			“{selected?.title}” di {zone.name} ditandai sudah dilakukan pada {savedAt}.
		</p>
		<p class="text-sm text-muted">Tanda ini hanya tersimpan di HP ini.</p>
		<button type="button" class="btn-primary" onclick={() => (done = false)}>Tutup</button>
		<button type="button" class="btn-outline" onclick={undo}>
			Batalkan, belum saya kerjakan
		</button>
	</div>
</Dialog>
