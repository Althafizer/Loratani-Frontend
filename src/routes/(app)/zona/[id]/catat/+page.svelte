<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConditionForm from '#lib/components/ConditionForm.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { SOIL_FIELDS } from '#lib/condition.ts';
	import type { ConditionFields } from '#lib/condition-steps.ts';
	import { formatDate } from '#lib/date.ts';
	import { cornersOf, insidePoint } from '#lib/geo.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const corners = $derived(cornersOf(zone.geojson_data));
	const empty = $derived<ConditionFields>({
		input_date: data.today,
		phase: '',
		leaf_color: '',
		leaf_condition: [],
		soil: Object.fromEntries(SOIL_FIELDS.map(({ key }) => [key, ''])) as ConditionFields['soil'],
		point: insidePoint(corners),
		notes: ''
	});
</script>

<svelte:head><title>Catat kondisi {zone.name} | Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)/zona/[id]', { id: zone.id })} backLabel={zone.name} />

<main class="flex flex-1 flex-col gap-4 px-5 pt-1 lg:px-0">
	{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
	{#if zone.harvest_date}
		<h1 class="text-3xl font-bold">Catat kondisi</h1>
		<p class="card">Petak ini sudah dipanen, jadi kondisi baru tidak bisa dicatat.</p>
	{:else if data.period.start_date > data.today}
		<h1 class="text-3xl font-bold">Catat kondisi</h1>
		<p class="card">
			Kondisi bisa dicatat mulai hari tanam, {formatDate(data.period.start_date)}.
		</p>
	{:else if corners.length === 0}
		<h1 class="text-3xl font-bold">Catat kondisi</h1>
		<div class="flex flex-col gap-1 card">
			<p>
				Batas petak ini belum ditandai di peta. Tandai dulu, supaya tempat ukurnya bisa dicocokkan.
			</p>
			<a href={resolve('/(app)/zona/[id]/ubah', { id: zone.id })} class="link self-start">
				Ubah petak
			</a>
		</div>
	{:else}
		<ConditionForm
			title="Catat kondisi"
			values={{ ...empty, ...form?.values }}
			errors={form?.errors}
			period={data.period}
			today={data.today}
			{corners}
			draftKey={zone.id}
			device={data.device}
			fromDevice={data.wanted && data.device !== undefined}
			submit="Simpan catatan"
			done="Catatan disimpan"
		/>
	{/if}
</main>
