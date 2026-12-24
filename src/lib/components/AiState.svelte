<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ConditionWithAi } from '#lib/types.ts';
	import Form from './Form.svelte';

	let { condition, harvested }: { condition: ConditionWithAi; harvested: boolean } = $props();
</script>

<!-- Keadaan AI selama rekomendasi untuk satu catatan belum ada. -->
{#if condition.ai === 'menunggu'}
	<section class="flex items-center gap-4 card" role="status">
		<span
			class="size-9 shrink-0 animate-spin rounded-full border-4 border-divider border-t-forest motion-reduce:animate-none"
		></span>
		<div>
			<h2 class="text-[17px] font-bold">AI sedang menyusun rekomendasi</h2>
			<p class="text-[15px] text-muted">
				Biasanya kurang dari 2 menit. Anda boleh meninggalkan halaman ini.
			</p>
		</div>
	</section>
{:else if condition.ai !== 'ada'}
	<section class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">
			{condition.ai === 'gagal' ? 'Rekomendasi belum berhasil dibuat' : 'Belum ada rekomendasi'}
		</h2>
		<p class="text-[15px] text-muted">
			{#if harvested}
				Zona ini sudah dipanen, jadi rekomendasi baru tidak bisa diminta.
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
					<button class="btn-primary" disabled={sending}>
						{sending ? 'Mengirim…' : condition.ai === 'gagal' ? 'Coba lagi' : 'Minta rekomendasi'}
					</button>
				{/snippet}
			</Form>
		{/if}
	</section>
{/if}
