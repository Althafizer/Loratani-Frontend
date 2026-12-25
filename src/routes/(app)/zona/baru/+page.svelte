<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ZoneForm from '#lib/components/ZoneForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Tambah zona · Loratani</title></svelte:head>

<PageHeader
	back={resolve(`/(app)?musim=${data.period.id}`)}
	backLabel="Beranda"
	title="Tambah zona"
	subtitle={data.period.name}
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<ZoneForm
		values={form?.values}
		initialPoints={form?.points}
		errors={form?.errors}
		others={data.others}
		submit="Simpan zona"
		done="Zona disimpan"
	/>
</main>
