<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ZoneForm from '#lib/components/ZoneForm.svelte';
	import { cornersOf } from '#lib/geo.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
</script>

<svelte:head><title>Ubah {zone.name} · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Ubah zona"
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<ZoneForm
		action="?/simpan"
		values={form?.values ? { ...zone, ...form.values } : zone}
		initialPoints={form?.points ?? cornersOf(zone.geojson_data)}
		errors={form?.errors}
		others={data.others}
		regionRequired={data.regionRequired}
		harvested={zone.harvest_date !== null}
		submit="Simpan perubahan"
		done="Perubahan zona disimpan"
	/>
	<Form action="?/hapus" done="Zona dihapus">
		{#snippet children(sending)}
			<ConfirmDialog label="Hapus zona" title="Hapus {zone.name}?" confirm="Ya, hapus" {sending}>
				Semua catatan dan rekomendasi zona ini ikut terhapus. Data yang dihapus tidak bisa
				dikembalikan.
			</ConfirmDialog>
		{/snippet}
	</Form>
</main>
