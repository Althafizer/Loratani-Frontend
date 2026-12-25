<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PlantAge from '#lib/components/PlantAge.svelte';
	import { leafScale, PHASES, SYMPTOMS } from '#lib/condition.ts';
	import { daysBetween, formatDate, formatShort } from '#lib/date.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	const period = $derived(data.period);
	const planted = $derived(period.start_date <= data.today);
	const [status, color] = $derived(
		zone.harvest_date
			? ['Sudah panen', 'bg-divider text-muted']
			: planted
				? ['Sedang berjalan', 'bg-good-soft text-good']
				: ['Akan datang', 'bg-warn-soft text-warn']
	);
</script>

<svelte:head><title>Musim tanam {zone.name} · Loratani</title></svelte:head>

<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Musim tanam"
	subtitle="{zone.name} · {period.name}"
/>

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<section class="flex flex-col gap-4 card">
		<div class="flex items-center justify-between gap-3">
			<span class={['rounded-lg px-2.5 py-1 text-sm font-bold', color]}>{status}</span>
			<span class="text-sm text-muted">Tanam {formatDate(period.start_date)}</span>
		</div>
		<PlantAge start={period.start_date} harvest={zone.harvest_date} today={data.today} large />
		<dl class="flex flex-col gap-3 border-t border-divider pt-3.5">
			<div>
				<dt class="text-sm text-muted">Varietas</dt>
				<dd class="text-[17px] font-semibold break-words">{zone.variety}</dd>
			</div>
			<div>
				<dt class="text-sm text-muted">Perkiraan panen</dt>
				<dd class="text-[17px] font-semibold">{formatDate(period.end_date)}</dd>
			</div>
		</dl>
		<a href={resolve('/(app)/musim/[id]', { id: period.id })} class="btn-outline">
			Ubah tanggal musim
		</a>
	</section>

	{#if data.conditions.length > 0}
		<section class="flex flex-col gap-1 card">
			<div class="flex items-center justify-between gap-3">
				<h2 class="text-xl font-bold">Catatan tanaman</h2>
				{#if !zone.harvest_date}
					<a
						href={resolve('/(app)/zona/[id]/catat', { id: zone.id })}
						class="flex min-h-11 items-center text-[15px] font-semibold underline"
					>
						+ Catat
					</a>
				{/if}
			</div>
			<ul class="divide-y divide-divider">
				{#each data.conditions as condition (condition.id)}
					<li>
						<a
							href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
								id: zone.id,
								catatan: condition.id
							})}
							class="flex items-center gap-3.5 py-3.5"
						>
							<span
								class="flex size-11 shrink-0 items-center justify-center rounded-xl font-bold text-white"
								style:background={condition.leaf_color}
								style:text-shadow="0 0 3px #000"
							>
								{leafScale(condition.leaf_color)}
							</span>
							<span>
								<span class="block font-semibold">
									{formatShort(condition.input_date)} · HST {daysBetween(
										period.start_date,
										condition.input_date
									)} · {PHASES[condition.phase]}
								</span>
								<span class="text-sm text-muted">
									{condition.leaf_condition.map((symptom) => SYMPTOMS[symptom]).join(', ')}
								</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if planted && !zone.harvest_date}
		<section class="flex flex-col gap-3.5 card">
			<h2 class="text-xl font-bold">Sudah panen?</h2>
			<p class="text-[15px] text-muted">
				Akhiri musim zona ini setelah panen. Setelah itu, kondisi dan rekomendasi baru tidak bisa
				ditambahkan.
			</p>
			<Form class="flex flex-col gap-3.5" done="Tanggal panen disimpan">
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
						label="Akhiri musim tanam"
						title="Akhiri musim tanam {zone.name}?"
						confirm="Ya, sudah panen"
						{sending}
					>
						Tanggal panen hanya bisa diisi sekali dan tidak bisa diubah lagi. Pastikan tanggalnya
						sudah benar.
					</ConfirmDialog>
				{/snippet}
			</Form>
		</section>
	{/if}
</main>
