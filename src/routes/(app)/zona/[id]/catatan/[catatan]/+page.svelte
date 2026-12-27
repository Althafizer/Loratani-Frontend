<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import AiState from '#lib/components/AiState.svelte';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Form from '#lib/components/Form.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhBadge from '#lib/components/PhBadge.svelte';
	import Recommendations from '#lib/components/Recommendations.svelte';
	import {
		CAUTION,
		formatNumber,
		freshRecommendations,
		leafLabel,
		PHASE_NOTES,
		PHASES,
		isMeasured,
		SOIL_FIELDS,
		SYMPTOMS
	} from '#lib/condition.ts';
	import { daysBetween, formatDate } from '#lib/date.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import { NUTRIENT_NOTE } from '#lib/summary.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const condition = $derived(data.condition);
	const advice = $derived(freshRecommendations(condition));
	const age = $derived(daysBetween(data.period.start_date, condition.input_date));
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
</script>

<svelte:head><title>Catatan {formatDate(condition.input_date)} | Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Catatan {formatDate(condition.input_date)}"
	subtitle={age < 0 ? zone.name : `${zone.name}, ${age} hari setelah tanam`}
/>

<main
	data-hold={marks.ready ? undefined : true}
	class="flex flex-col gap-5 px-5 pt-2 md:grid md:grid-cols-2 md:items-start lg:gap-7 lg:px-0"
>
	<div class="flex flex-col gap-5">
		{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
		<AiState {condition} harvested={zone.harvest_date !== null} />
		{#if advice.length > 0}
			<div>
				<h2 class="text-xl font-bold">Saran dari catatan ini</h2>
				<p class="text-sm text-muted">Dibuat AI dan bisa keliru. {CAUTION}</p>
			</div>
			<Recommendations items={advice} date={condition.input_date} {zone} {marks} />
		{/if}
	</div>

	<div class="flex flex-col gap-5">
		<section class="flex flex-col gap-2 card">
			<h2 class="text-xl font-bold">Angka tanah</h2>
			<dl class="divide-y divide-divider">
				{#each SOIL_FIELDS as { key, label, unit } (key)}
					<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
						<dt>{label}</dt>
						<dd class="flex items-center gap-3 text-lg font-bold">
							{#if key === 'ph'}<PhBadge ph={condition.ph} />{/if}
							{#if isMeasured(key, condition)}
								{formatNumber(condition[key])}
								{unit}
							{:else}
								<span class="text-base font-normal text-muted">Tidak diukur</span>
							{/if}
						</dd>
					</div>
				{/each}
			</dl>
			<p class="text-sm text-muted">{NUTRIENT_NOTE}</p>
		</section>

		<section class="flex flex-col gap-2 card">
			<h2 class="text-xl font-bold">Tanaman</h2>
			<dl class="divide-y divide-divider">
				<div class="py-2.5">
					<dt class="text-sm text-muted">Fase padi</dt>
					<dd>
						<b class="font-semibold">{PHASES[condition.phase]}</b>, {PHASE_NOTES[condition.phase]}
					</dd>
				</div>
				<div class="py-2.5">
					<dt class="text-sm text-muted">Warna daun</dt>
					<dd class="flex items-center gap-2.5 font-semibold">
						<span class="size-7 rounded-lg" style:background={condition.leaf_color}></span>
						{leafLabel(condition.leaf_color) || condition.leaf_color}
					</dd>
					{#if leafLabel(condition.leaf_color)}
						<dd class="pt-1 text-sm text-muted">
							Skalanya dari Bagan Warna Daun, kartu warna untuk mencocokkan daun padi.
						</dd>
					{/if}
				</div>
				<div class="py-2.5">
					<dt class="text-sm text-muted">Gejala daun</dt>
					<dd class="font-semibold">
						{condition.leaf_condition.map((symptom) => SYMPTOMS[symptom]).join(', ')}
					</dd>
				</div>
				{#if condition.notes}
					<div class="py-2.5">
						<dt class="text-sm text-muted">Catatan Anda</dt>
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
				<Icon name="edit" />Ubah catatan
			</a>
			<Form action="?/hapus" done="Catatan dihapus">
				{#snippet children(sending)}
					<ConfirmDialog
						label="Hapus catatan"
						title="Hapus catatan ini?"
						confirm="Ya, hapus"
						{sending}
					>
						Saran dari catatan ini ikut terhapus. Yang sudah dihapus tidak bisa dikembalikan.
					</ConfirmDialog>
				{/snippet}
			</Form>
		{/if}
	</div>
</main>
