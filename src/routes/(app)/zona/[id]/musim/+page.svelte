<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhaseFigure from '#lib/components/PhaseFigure.svelte';
	import PlantAge from '#lib/components/PlantAge.svelte';
	import { leafLabel, PHASE_NOTES, PHASES, SYMPTOMS } from '#lib/condition.ts';
	import { daysBetween, formatDate } from '#lib/date.ts';
	import { inPlotWords, plotLook } from '#lib/plot.ts';
	import type { Phase } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const period = $derived(data.period);
	const planted = $derived(period.start_date <= data.today);
	const stage = $derived(
		plotLook({ ...zone, conditions: data.conditions }, period, data.today).growth.stage
	);
	const PHASE_LIST = Object.keys(PHASES) as Phase[];
	const look = $derived(
		zone.harvest_date
			? ({ label: 'Sudah panen', tone: 'none', icon: 'harvest' } as const)
			: planted
				? ({ label: 'Sedang berjalan', tone: 'good', icon: 'check' } as const)
				: ({ label: 'Belum mulai', tone: 'none', icon: 'clock' } as const)
	);
</script>

<svelte:head><title>Padi dan panen {zone.name} | Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Padi dan panen"
	subtitle="{zone.name}, {period.name}"
/>

<main class="flex flex-col gap-5 px-5 pt-2 md:grid md:grid-cols-2 md:items-start lg:gap-7 lg:px-0">
	<div class="flex flex-col gap-5">
		{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
		<section class="flex flex-col gap-4 card">
			<div class="self-start">
				<Badge tone={look.tone} icon={look.icon}>{look.label}</Badge>
			</div>
			<PlantAge start={period.start_date} harvest={zone.harvest_date} today={data.today} large />
			{#if stage !== 'panen' && stage !== 'lahan'}
				<div>
					<ul class="flex flex-col gap-1.5">
						{#each PHASE_LIST as phase (phase)}
							<li
								class={[
									'flex items-center gap-3 rounded-2xl border-2 py-1.5 pr-3 pl-2 leading-snug',
									phase === stage ? 'border-forest bg-selected' : 'border-transparent'
								]}
							>
								<span class="w-14 shrink-0"><PhaseFigure {phase} /></span>
								<span>
									<b>{PHASES[phase]}{phase === stage ? ' (sekarang)' : ''}</b>
									<span class="block">{PHASE_NOTES[phase]}</span>
								</span>
							</li>
						{/each}
					</ul>
					<p class="pt-2 text-sm text-muted">
						{data.conditions.at(0)?.phase === stage
							? 'Fasenya dari catatan Anda.'
							: 'Fasenya diperkirakan dari tanggal panen.'}
					</p>
				</div>
			{/if}
			<dl class="flex flex-col gap-3 border-t border-divider pt-4">
				{#each [['Ditanam', formatDate(period.start_date)], ['Perkiraan panen', formatDate(period.end_date)], ['Varietas (jenis padi)', zone.variety]] as [name, value] (name)}
					<div>
						<dt class="text-sm text-muted">{name}</dt>
						<dd class="font-semibold break-words">{value}</dd>
					</div>
				{/each}
			</dl>
			<a href={resolve('/(app)/musim/[id]', { id: period.id })} class="btn-outline">
				<Icon name="edit" />Ubah tanggal musim
			</a>
		</section>

		{#if planted && !zone.harvest_date}
			<section class="flex flex-col gap-4 card">
				<h2 class="text-xl font-bold">Sudah panen?</h2>
				<p>
					Isi tanggal panennya. Sesudah itu, kondisi dan saran baru untuk petak ini tidak bisa
					ditambahkan.
				</p>
				<Form class="flex flex-col gap-4" done="Tanggal panen disimpan">
					{#snippet children(sending)}
						<Field
							label="Tanggal panen"
							name="harvest_date"
							type="date"
							required
							min={period.start_date}
							max={data.today}
							value={form?.harvest_date ?? ''}
							error={form?.error}
						/>
						<ConfirmDialog
							label="Simpan tanggal panen"
							title="{zone.name} sudah dipanen?"
							confirm="Ya, sudah panen"
							{sending}
						>
							Tanggal panen hanya bisa diisi sekali. Pastikan tanggalnya sudah benar.
						</ConfirmDialog>
					{/snippet}
				</Form>
			</section>
		{/if}
	</div>

	{#if data.conditions.length > 0}
		<section class="flex flex-col gap-1 card">
			<h2 class="text-xl font-bold">Catatan tanaman</h2>
			<ul class="divide-y divide-divider">
				{#each data.conditions as condition (condition.id)}
					<li>
						<a
							href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
								id: zone.id,
								catatan: condition.id
							})}
							class="-mx-2 my-1 flex min-h-19 items-center gap-3.5 rounded-2xl px-2 py-2 hover:bg-selected"
						>
							<span
								class="size-12 shrink-0 rounded-2xl"
								style:background={condition.leaf_color}
								aria-hidden="true"
							></span>
							<span class="flex min-w-0 flex-1 flex-col leading-snug">
								<b class="text-lg leading-snug">{formatDate(condition.input_date)}</b>
								<span>
									{PHASES[condition.phase]} ({PHASE_NOTES[condition.phase]}), umur {daysBetween(
										period.start_date,
										condition.input_date
									)} hari
								</span>
								<span class="text-sm text-muted">
									Daun {leafLabel(condition.leaf_color).toLowerCase() || '-'}. {condition.leaf_condition
										.map((symptom) => SYMPTOMS[symptom])
										.join(', ')}
								</span>
							</span>
							<Icon name="next" class="size-6 text-muted" />
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>
