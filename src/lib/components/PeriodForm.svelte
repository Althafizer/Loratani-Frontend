<script lang="ts">
	import type { Period } from '#lib/types.ts';
	import Field from './Field.svelte';
	import Form from './Form.svelte';

	type Values = Pick<Period, 'name' | 'start_date' | 'end_date'>;
	let {
		values,
		errors,
		submit,
		...rest
	}: {
		values?: Values;
		errors?: Partial<Record<keyof Values, string>>;
		submit: string;
		action?: string;
		done: string;
	} = $props();
</script>

<Form {...rest} class="flex flex-col gap-5 card lg:p-8">
	{#snippet children(sending)}
		<Field
			label="Nama musim"
			name="name"
			required
			maxlength={100}
			placeholder="Contoh: Musim hujan 2026"
			value={values?.name ?? ''}
			error={errors?.name}
		/>
		<Field
			label="Tanggal tanam"
			name="start_date"
			type="date"
			required
			min="2000-01-01"
			max="2100-12-31"
			value={values?.start_date ?? ''}
			error={errors?.start_date}
		/>
		<Field
			label="Perkiraan panen"
			hint="biasanya sekitar 4 bulan setelah tanam"
			name="end_date"
			type="date"
			required
			min="2000-01-01"
			max="2100-12-31"
			value={values?.end_date ?? ''}
			error={errors?.end_date}
		/>
		<button class="mt-1 btn-primary" disabled={sending}>
			{sending ? 'Menyimpan…' : submit}
		</button>
	{/snippet}
</Form>
