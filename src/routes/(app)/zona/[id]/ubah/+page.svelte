<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ZoneForm from '#lib/components/ZoneForm.svelte';
	import { cornersOf } from '#lib/geo.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
</script>

<svelte:head><title>Ubah {zone.name} · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Ubah petak"
/>

<main class="flex flex-col gap-4 px-5 pt-2 lg:px-0">
	{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
	<ZoneForm
		action="?/simpan"
		values={form?.values ? { ...zone, ...form.values } : zone}
		initialPoints={form?.points ?? cornersOf(zone.geojson_data)}
		errors={form?.errors}
		others={data.others}
		regionRequired={data.regionRequired}
		harvested={zone.harvest_date !== null}
		submit="Simpan perubahan"
		done="Perubahan petak disimpan"
	/>
	<Form action="?/hapus" done="Petak dihapus" class="mt-4 lg:w-1/2 lg:pr-3.5">
		{#snippet children(sending)}
			<ConfirmDialog
				label="Hapus petak ini"
				title="Hapus {zone.name}?"
				confirm="Ya, hapus"
				{sending}
			>
				Semua catatan dan saran petak ini ikut terhapus. Yang sudah dihapus tidak bisa dikembalikan.
			</ConfirmDialog>
		{/snippet}
	</Form>
</main>
