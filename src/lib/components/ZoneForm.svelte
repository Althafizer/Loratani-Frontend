<script lang="ts">
	import { untrack } from 'svelte';
	import { inPlotWords } from '#lib/plot.ts';
	import type { RegionNames } from '#lib/region.ts';
	import type { Point, Zone } from '#lib/types.ts';
	import Alert from './Alert.svelte';
	import Field from './Field.svelte';
	import Form from './Form.svelte';
	import RegionFields from './RegionFields.svelte';
	import ZoneMap from './ZoneMap.svelte';

	type Values = Pick<Zone, 'name' | 'variety'> & RegionNames & { description: string | null };
	let {
		values,
		initialPoints = [],
		errors,
		others,
		harvested = false,
		regionRequired = true,
		submit,
		...rest
	}: {
		values?: Values;
		initialPoints?: Point[];
		errors?: Partial<Record<keyof Values | 'points', string>>;
		others: { name: string; points: Point[] }[];
		harvested?: boolean;
		regionRequired?: boolean;
		submit: string;
		action?: string;
		done: string;
	} = $props();

	let points = $state.raw(untrack(() => initialPoints));
	let pointsError = $derived(errors?.points);

	function setPoints(next: Point[]): void {
		points = next;
		// Pesan lama tidak berlaku lagi begitu batasnya diubah.
		pointsError = undefined;
	}
</script>

<Form
	{...rest}
	class={['flex flex-col gap-5', !harvested && 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-7']}
>
	{#snippet children(sending)}
		<div class="flex flex-col gap-5">
			<div class="flex flex-col gap-5 card">
				<Field
					label="Nama petak"
					name="name"
					required
					maxlength={100}
					placeholder="Contoh: Petak utara"
					value={values?.name ?? ''}
					error={errors?.name}
				/>
				{#if harvested}
					<p>
						Petak ini sudah dipanen, jadi varietas, lokasi, dan batasnya tidak bisa diubah lagi.
					</p>
				{:else}
					<Field
						label="Varietas (jenis padi)"
						name="variety"
						required
						maxlength={100}
						placeholder="Contoh: Inpari 32"
						value={values?.variety ?? ''}
						error={errors?.variety}
					/>
				{/if}
				<Field
					label="Catatan"
					hint="boleh kosong"
					name="description"
					maxlength={500}
					value={values?.description ?? ''}
				/>
			</div>
			{#if !harvested}
				<RegionFields {values} {errors} required={regionRequired} />
			{/if}
		</div>
		<div class="flex flex-col gap-5">
			{#if !harvested}
				<fieldset
					class="flex flex-col gap-4 card"
					aria-describedby={pointsError ? 'points-error' : undefined}
				>
					<legend class="float-left w-full text-xl font-bold">Batas petak di peta</legend>
					{#if pointsError}
						<div id="points-error"><Alert>{inPlotWords(pointsError)}</Alert></div>
					{/if}
					<ZoneMap
						bind:points={() => points, setPoints}
						{others}
						editable
						label="Peta untuk menggambar batas petak"
					/>
					<input type="hidden" name="points" value={JSON.stringify(points)} />
				</fieldset>
			{/if}
			<button class="btn-primary" disabled={sending}>
				{sending ? 'Menyimpan…' : submit}
			</button>
		</div>
	{/snippet}
</Form>
