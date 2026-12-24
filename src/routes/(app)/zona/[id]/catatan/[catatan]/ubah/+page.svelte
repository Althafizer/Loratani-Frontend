<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConditionForm from '#lib/components/ConditionForm.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { SOIL_FIELDS } from '#lib/condition.ts';
	import { cornersOf } from '#lib/geo.ts';
	import type { Soil } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const condition = $derived(data.condition);
	const saved = $derived({
		...condition,
		notes: condition.notes ?? '',
		soil: Object.fromEntries(
			SOIL_FIELDS.map(({ key }) => [key, String(condition[key]).replace('.', ',')])
		) as Record<keyof Soil, string>
	});
</script>

<svelte:head><title>Ubah catatan · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]/catatan/[catatan]', { id: zone.id, catatan: condition.id })}
	backLabel="Catatan"
	title="Ubah catatan"
	subtitle={zone.name}
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	{#if zone.harvest_date}
		<p class="card text-muted">Zona ini sudah dipanen, jadi catatannya tidak bisa diubah.</p>
	{:else}
		<ConditionForm
			values={form?.values ?? saved}
			errors={form?.errors}
			period={data.period}
			today={data.today}
			corners={cornersOf(zone.geojson_data)}
			point={[condition.coordinate.lng, condition.coordinate.lat]}
			submit="Simpan perubahan"
			done="Perubahan catatan disimpan"
		/>
	{/if}
</main>
