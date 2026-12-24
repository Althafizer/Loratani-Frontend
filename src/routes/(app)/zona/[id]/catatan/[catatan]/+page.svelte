<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import AiState from '#lib/components/AiState.svelte';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhBadge from '#lib/components/PhBadge.svelte';
	import Recommendations from '#lib/components/Recommendations.svelte';
	import {
		formatNumber,
		freshRecommendations,
		leafScale,
		PHASES,
		SOIL_FIELDS,
		SYMPTOMS
	} from '#lib/condition.ts';
	import { daysBetween, formatDate } from '#lib/date.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const condition = $derived(data.condition);
	const scale = $derived(leafScale(condition.leaf_color));
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
</script>

<svelte:head><title>Catatan {formatDate(condition.input_date)} · Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Catatan {formatDate(condition.input_date)}"
	subtitle="{zone.name} · HST {daysBetween(data.period.start_date, condition.input_date)}"
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<AiState {condition} harvested={zone.harvest_date !== null} />
	<Recommendations
		items={freshRecommendations(condition)}
		date={condition.input_date}
		{zone}
		{marks}
	/>

	<section class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">Data tanah</h2>
		<dl class="divide-y divide-divider">
			{#each SOIL_FIELDS as { key, label, unit } (key)}
				<div class="flex items-center justify-between gap-3 py-2.5">
					<dt class="text-muted">{label}</dt>
					<dd class="flex items-center gap-3 text-lg font-bold">
						{formatNumber(condition[key])}
						{unit}{#if key === 'ph'}<PhBadge ph={condition.ph} />{/if}
					</dd>
				</div>
			{/each}
		</dl>
	</section>

	<section class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">Tanaman</h2>
		<dl class="divide-y divide-divider">
			<div class="flex justify-between gap-3 py-2.5">
				<dt class="text-muted">Fase</dt>
				<dd class="font-semibold">{PHASES[condition.phase]}</dd>
			</div>
			<div class="flex items-center justify-between gap-3 py-2.5">
				<dt class="text-muted">Warna daun</dt>
				<dd class="flex items-center gap-2 font-semibold">
					<span class="size-7 rounded-lg" style:background={condition.leaf_color}></span>
					{scale ? `Skala ${scale}` : condition.leaf_color}
				</dd>
			</div>
			<div class="flex justify-between gap-3 py-2.5">
				<dt class="text-muted">Gejala</dt>
				<dd class="text-right font-semibold">
					{condition.leaf_condition.map((symptom) => SYMPTOMS[symptom]).join(', ')}
				</dd>
			</div>
			{#if condition.notes}
				<div class="py-2.5">
					<dt class="text-muted">Catatan</dt>
					<dd class="break-words whitespace-pre-line">{condition.notes}</dd>
				</div>
			{/if}
		</dl>
	</section>

	{#if !zone.harvest_date}
		<a
			href={resolve('/(app)/zona/[id]/catatan/[catatan]/ubah', {
				id: zone.id,
				catatan: condition.id
			})}
			class="btn-outline"
		>
			Ubah catatan
		</a>
		<Form action="?/hapus" done="Catatan dihapus">
			{#snippet children(sending)}
				<ConfirmDialog
					label="Hapus catatan"
					title="Hapus catatan ini?"
					confirm="Ya, hapus"
					{sending}
				>
					Rekomendasi dari catatan ini ikut terhapus. Data yang dihapus tidak bisa dikembalikan.
				</ConfirmDialog>
			{/snippet}
		</Form>
	{/if}
</main>
