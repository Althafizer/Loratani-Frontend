<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PeriodForm from '#lib/components/PeriodForm.svelte';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Ubah musim tanam · Loratani</title></svelte:head>

<div class="split">
	<PageHeader
		back={resolve('/(app)/musim')}
		backLabel="Musim tanam"
		title="Ubah musim tanam"
		subtitle="Umur padi dihitung dari tanggal tanam."
	/>

	<main class="flex flex-col gap-4 px-5 pt-2 lg:px-0 lg:pt-7">
		{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
		<PeriodForm
			action="?/simpan"
			values={form?.values ?? data.period}
			errors={form?.errors}
			submit="Simpan perubahan"
			done="Perubahan musim disimpan"
		/>
		<Form action="?/hapus" done="Musim tanam dihapus" class="mt-4">
			{#snippet children(sending)}
				<ConfirmDialog
					label="Hapus musim ini"
					title="Hapus {data.period.name}?"
					confirm="Ya, hapus"
					{sending}
				>
					{#if data.zoneCount > 0}
						{data.zoneCount} petak di musim ini ikut terhapus, bersama semua catatan dan sarannya.
					{/if}
					Yang sudah dihapus tidak bisa dikembalikan.
				</ConfirmDialog>
			{/snippet}
		</Form>
	</main>
</div>
