<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { inPlotWords } from '#lib/plot.ts';

	let {
		label,
		hint,
		error,
		value = $bindable(),
		...rest
	}: { label: string; hint?: string; error?: string; value?: string } & Omit<
		HTMLInputAttributes,
		'value'
	> = $props();

	const id = $props.id();
</script>

<div class="flex flex-col gap-2">
	<label for={id} class="font-semibold">
		{label}{#if hint}<span class="ml-1 font-normal text-muted">({hint})</span>{/if}
	</label>
	<input
		{...rest}
		{id}
		bind:value
		aria-invalid={error ? true : rest['aria-invalid']}
		aria-describedby={error ? `${id}-error` : undefined}
		class="field"
	/>
	{#if error}<p id="{id}-error" class="font-semibold text-danger">{inPlotWords(error)}</p>{/if}
</div>
