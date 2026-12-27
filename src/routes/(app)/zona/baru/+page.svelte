<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ZoneForm from '#lib/components/ZoneForm.svelte';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Tambah petak | Loratani</title></svelte:head>

<PageHeader
	back={resolve(`/(app)/(tab)/sawah?musim=${data.period.id}`)}
	backLabel="Sawah"
	title="Tambah petak"
	subtitle={data.period.name}
/>

<main class="flex flex-col gap-4 px-5 pt-2 lg:px-0">
	{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
	<ZoneForm
		values={form?.values}
		initialPoints={form?.points}
		errors={form?.errors}
		others={data.others}
		submit="Simpan petak"
		done="Petak disimpan"
	/>
</main>
