<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ConditionWithAi } from '#lib/types.ts';
	import Form from './Form.svelte';

	let {
		condition,
		harvested,
		primary = true
	}: {
		condition: ConditionWithAi;
		harvested: boolean;
		/** Tombolnya kuning; matikan bila halaman sudah punya tombol utama lain. */
		primary?: boolean;
	} = $props();
</script>

<!-- Keadaan AI selama rekomendasi untuk satu catatan belum ada. -->
{#if condition.ai === 'menunggu'}
	<section class="flex items-center gap-4 card" role="status">
		<span
			class="size-9 shrink-0 animate-spin rounded-full border-4 border-divider border-t-forest motion-reduce:animate-none"
		></span>
		<div>
			<h2 class="text-lg font-bold">AI sedang menyusun saran</h2>
			<p class="text-muted">Biasanya kurang dari 2 menit. Anda boleh meninggalkan halaman ini.</p>
		</div>
	</section>
{:else if condition.ai !== 'ada'}
	<section class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">
			{condition.ai === 'gagal' ? 'Saran belum berhasil dibuat' : 'Belum ada saran'}
		</h2>
		<p class="text-muted">
			{#if harvested}
				Petak ini sudah dipanen, jadi saran baru tidak bisa diminta.
			{:else if condition.ai === 'gagal'}
				Catatan Anda aman tersimpan, tetapi layanan AI tidak menjawab. Coba lagi beberapa saat lagi.
			{:else}
				Minta AI menyusun saran dari catatan ini.
			{/if}
		</p>
		{#if !harvested}
			<Form
				action="{resolve('/(app)/zona/[id]/catatan/[catatan]', {
					id: condition.zone_id,
					catatan: condition.id
				})}?/minta"
			>
				{#snippet children(sending)}
					<button class={primary ? 'btn-primary' : 'btn-outline'} disabled={sending}>
						{sending ? 'Mengirim…' : condition.ai === 'gagal' ? 'Coba lagi' : 'Minta saran'}
					</button>
				{/snippet}
			</Form>
		{/if}
	</section>
{/if}
