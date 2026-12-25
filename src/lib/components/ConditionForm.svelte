<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { expectedPhase, LEAF_COLORS, PHASES, SOIL_FIELDS, SYMPTOMS } from '#lib/condition.ts';
	import { isDate } from '#lib/date.ts';
	import type { Period, Point, Soil } from '#lib/types.ts';
	import Field from './Field.svelte';
	import Form from './Form.svelte';
	import PointMap from './PointMap.svelte';

	interface Values {
		input_date: string;
		phase: string;
		leaf_color: string;
		leaf_condition: string[];
		notes: string;
		/** Isian awal data tanah; nanti bisa juga berasal dari sensor. */
		soil?: Record<keyof Soil, string>;
	}
	let {
		values,
		errors,
		period,
		today,
		corners,
		point,
		submit,
		...rest
	}: {
		values: Values;
		errors?: Partial<Record<string, string>>;
		period: Period;
		today: string;
		corners: Point[];
		point: Point;
		submit: string;
		action?: string;
		done: string;
	} = $props();

	let date = $state(untrack(() => values.input_date));
	let symptoms = $state(untrack(() => values.leaf_condition));
	const expected = $derived(isDate(date) ? expectedPhase(date, period.end_date) : undefined);
	const choice =
		'flex items-center gap-3 rounded-[14px] border-2 border-line px-4 has-checked:border-forest has-checked:bg-selected has-checked:font-semibold';

	/** "Tidak ada gejala" dan gejala lain saling meniadakan. */
	function pickSymptom(symptom: string): void {
		symptoms = symptoms.filter((other) =>
			symptom === 'tidak_ada_gejala' ? other === symptom : other !== 'tidak_ada_gejala'
		);
	}
</script>

{#snippet section(number: number, title: string, body: Snippet, error?: string, optional = false)}
	<fieldset
		class="flex flex-col gap-3 card"
		aria-describedby={error ? `section-${number}-error` : undefined}
	>
		<!-- `float` membuat legend ikut di dalam kotak putih, bukan di garis tepinya. -->
		<legend class="float-left flex w-full items-center gap-2.5 text-[19px] font-bold">
			<span
				class="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-forest text-[15px] text-sun"
			>
				{number}
			</span>{title}
			{#if optional}<span class="text-[15px] font-normal text-muted">(boleh kosong)</span>{/if}
		</legend>
		{@render body()}
		{#if error}
			<p id="section-{number}-error" role="alert" class="text-sm text-danger">{error}</p>
		{/if}
	</fieldset>
{/snippet}

{#snippet phaseBody()}
	{#each Object.entries(PHASES) as [value, label] (value)}
		<label class={[choice, 'min-h-[60px] text-[17px]']}>
			<input
				type="radio"
				name="phase"
				{value}
				required
				checked={values.phase === value}
				class="size-[22px] accent-forest"
			/><span class="flex-1">{label}</span>
			{#if value === expected}
				<span class="rounded-lg bg-sun px-2 py-1 text-xs font-semibold text-forest">
					perkiraan HST
				</span>
			{/if}
		</label>
	{/each}
{/snippet}

{#snippet leafBody()}
	<p class="text-[15px] text-muted">Pilih warna bagan yang paling mirip dengan daun padi.</p>
	<div class="grid grid-cols-4 gap-2">
		{#each LEAF_COLORS as { scale, hex } (scale)}
			<label
				class="flex flex-col items-center gap-2 rounded-[14px] border-2 border-line px-1 pt-2 pb-2.5 font-semibold has-checked:border-forest has-checked:bg-selected"
			>
				<span class="h-[72px] w-full rounded-[10px]" style:background={hex}></span>
				<span class="flex items-center gap-1 text-[15px]">
					<input
						type="radio"
						name="leaf_color"
						value={hex}
						required
						checked={values.leaf_color.toUpperCase() === hex}
						class="size-4 accent-forest"
						aria-label="Skala {scale}"
					/>{scale}
				</span>
			</label>
		{/each}
	</div>
	<div class="flex justify-between text-[13px] text-muted" aria-hidden="true">
		<span>Lebih pucat</span><span>Lebih hijau tua</span>
	</div>
{/snippet}

{#snippet symptomBody()}
	<p class="text-[15px] text-muted">Boleh pilih lebih dari satu.</p>
	<div class="flex flex-wrap gap-2">
		{#each Object.entries(SYMPTOMS) as [value, label] (value)}
			<label class={[choice, 'min-h-12 text-[15px]']}>
				<input
					type="checkbox"
					name="leaf_condition"
					{value}
					bind:group={symptoms}
					onchange={() => pickSymptom(value)}
					class="size-5 accent-forest"
				/>{label}
			</label>
		{/each}
	</div>
{/snippet}

{#snippet soilBody()}
	<p class="text-[15px] text-muted">Tulis angka dari alat ukur tanah Anda.</p>
	<div class="grid grid-cols-2 gap-x-3 gap-y-4">
		{#each SOIL_FIELDS as { key, label, unit } (key)}
			<Field
				{label}
				hint={unit || undefined}
				name={key}
				inputmode="decimal"
				autocomplete="off"
				required
				value={values.soil?.[key] ?? ''}
				error={errors?.[key]}
			/>
		{/each}
	</div>
{/snippet}

{#snippet pointBody()}
	<p class="text-[15px] text-muted">Geser titik atau ketuk peta di tempat tanah diukur.</p>
	<PointMap {corners} initial={point} />
{/snippet}

{#snippet notesBody()}
	<textarea
		name="notes"
		rows="3"
		maxlength="1000"
		aria-label="Tulis hal lain yang Anda lihat"
		placeholder="Contoh: air di petak sebelah timur surut"
		class="w-full rounded-[14px] border-2 border-line-strong px-4 py-3">{values.notes}</textarea
	>
{/snippet}

<Form {...rest} class="flex flex-col gap-[18px]">
	{#snippet children(sending)}
		<div class="card">
			<Field
				label="Tanggal pengukuran"
				name="input_date"
				type="date"
				required
				min={period.start_date}
				max={today}
				bind:value={date}
				error={errors?.input_date}
			/>
		</div>
		{@render section(1, 'Fase pertumbuhan', phaseBody, errors?.phase)}
		{@render section(2, 'Warna daun (BWD)', leafBody, errors?.leaf_color)}
		{@render section(3, 'Gejala pada daun', symptomBody, errors?.leaf_condition)}
		{@render section(4, 'Data tanah', soilBody)}
		{@render section(5, 'Titik pengukuran', pointBody, errors?.point)}
		{@render section(6, 'Catatan', notesBody, errors?.notes, true)}
		<div class="flex flex-col gap-2">
			<button class="btn-primary" disabled={sending}>{sending ? 'Menyimpan…' : submit}</button>
			<p class="text-center text-[13px] text-muted">
				Rekomendasi AI akan diperbarui setelah disimpan.
			</p>
		</div>
	{/snippet}
</Form>
