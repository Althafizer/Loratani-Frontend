<script lang="ts">
	import { untrack } from 'svelte';
	import type { RegionNames } from '#lib/region.ts';
	import type { Point, Zone } from '#lib/types.ts';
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

<Form {...rest} class="flex flex-col gap-[18px]">
	{#snippet children(sending)}
		<Field
			label="Nama zona"
			name="name"
			required
			maxlength={100}
			placeholder="Contoh: Zona A"
			value={values?.name ?? ''}
			error={errors?.name}
		/>
		{#if harvested}
			<p class="text-[15px] text-muted">
				Zona ini sudah dipanen, jadi varietas, lokasi, dan batasnya tidak bisa diubah lagi.
			</p>
		{:else}
			<Field
				label="Varietas padi"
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
		{#if !harvested}
			<RegionFields {values} {errors} required={regionRequired} />
			<fieldset aria-describedby={pointsError ? 'points-error' : undefined}>
				<legend class="mb-2 font-semibold">Batas zona</legend>
				<ZoneMap
					bind:points={() => points, setPoints}
					{others}
					editable
					label="Peta untuk menggambar batas zona"
				/>
				{#if pointsError}
					<p id="points-error" role="alert" class="mt-2 text-sm text-danger">{pointsError}</p>
				{/if}
				<input type="hidden" name="points" value={JSON.stringify(points)} />
			</fieldset>
		{/if}
		<button class="mt-1.5 btn-primary" disabled={sending}>
			{sending ? 'Menyimpan…' : submit}
		</button>
	{/snippet}
</Form>
