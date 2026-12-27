<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConditionForm from '#lib/components/ConditionForm.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { isMeasured, SOIL_FIELDS } from '#lib/condition.ts';
	import type { ConditionFields } from '#lib/condition-steps.ts';
	import { formatDate } from '#lib/date.ts';
	import { cornersOf } from '#lib/geo.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const condition = $derived(data.condition);
	const corners = $derived(cornersOf(zone.geojson_data));
	const saved = $derived<ConditionFields>({
		input_date: condition.input_date,
		phase: condition.phase,
		leaf_color: condition.leaf_color.toUpperCase(),
		leaf_condition: condition.leaf_condition,
		soil: Object.fromEntries(
			SOIL_FIELDS.map(({ key }) => [
				key,
				isMeasured(key, condition) ? String(condition[key]).replace('.', ',') : ''
			])
		) as ConditionFields['soil'],
		point: [condition.coordinate.lng, condition.coordinate.lat],
		notes: condition.notes ?? ''
	});
</script>

<svelte:head><title>Ubah catatan | Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]/catatan/[catatan]', { id: zone.id, catatan: condition.id })}
	backLabel="Catatan"
/>

<main class="flex flex-1 flex-col gap-4 px-5 pt-1 lg:px-0">
	{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
	{#if zone.harvest_date}
		<h1 class="text-3xl font-bold">Ubah catatan</h1>
		<p class="card">Petak ini sudah dipanen, jadi catatannya tidak bisa diubah.</p>
	{:else if corners.length === 0}
		<h1 class="text-3xl font-bold">Ubah catatan</h1>
		<div class="card">
			<p>
				Batas petak ini belum ditandai di peta. Tandai dulu, supaya tempat ukurnya bisa dicocokkan.
			</p>
			<a href={resolve('/(app)/zona/[id]/ubah', { id: zone.id })} class="link">Ubah petak</a>
		</div>
	{:else}
		<ConditionForm
			title="Catatan {zone.name}, {formatDate(condition.input_date)}"
			values={{ ...saved, ...form?.values }}
			errors={form?.errors}
			period={data.period}
			today={data.today}
			{corners}
			draftKey={condition.id}
			review
			submit="Simpan perubahan"
			done="Perubahan catatan disimpan"
		/>
	{/if}
</main>
