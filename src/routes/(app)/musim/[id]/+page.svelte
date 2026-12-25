<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PeriodForm from '#lib/components/PeriodForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Ubah musim tanam · Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)/musim')} backLabel="Musim tanam" title="Ubah musim tanam" />

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<PeriodForm
		action="?/simpan"
		values={form?.values ?? data.period}
		errors={form?.errors}
		submit="Simpan perubahan"
		done="Perubahan musim disimpan"
	/>
	<Form action="?/hapus" done="Musim tanam dihapus">
		{#snippet children(sending)}
			<ConfirmDialog
				label="Hapus musim tanam"
				title="Hapus {data.period.name}?"
				confirm="Ya, hapus"
				{sending}
			>
				{#if data.zoneCount > 0}
					{data.zoneCount} zona di musim ini beserta semua catatan dan rekomendasinya ikut terhapus.
				{/if}
				Data yang dihapus tidak bisa dikembalikan.
			</ConfirmDialog>
		{/snippet}
	</Form>
</main>
