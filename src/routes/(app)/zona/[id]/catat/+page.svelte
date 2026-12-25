<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConditionForm from '#lib/components/ConditionForm.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { cornersOf, insidePoint } from '#lib/geo.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const corners = $derived(cornersOf(zone.geojson_data));
	const empty = $derived({
		input_date: data.today,
		phase: '',
		leaf_color: '',
		leaf_condition: [],
		notes: ''
	});
</script>

<svelte:head><title>Catat kondisi {zone.name} · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Catat kondisi tanaman"
	subtitle="{zone.name} · {data.period.name}"
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	{#if zone.harvest_date}
		<p class="card text-muted">Zona ini sudah dipanen, jadi kondisi baru tidak bisa dicatat.</p>
	{:else if data.period.start_date > data.today}
		<p class="card text-muted">Kondisi bisa dicatat mulai hari tanam.</p>
	{:else}
		<ConditionForm
			values={form?.values ?? empty}
			errors={form?.errors}
			period={data.period}
			today={data.today}
			{corners}
			point={insidePoint(corners)}
			submit="Simpan catatan"
			done="Catatan disimpan"
		/>
	{/if}
</main>
