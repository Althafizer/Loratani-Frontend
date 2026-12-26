<script lang="ts">
	import type { HTMLSelectAttributes } from 'svelte/elements';

	let {
		label,
		options,
		error,
		value,
		...rest
	}: {
		label: string;
		options: Record<string, string>;
		error?: string;
		value: string;
	} & Omit<HTMLSelectAttributes, 'value'> = $props();

	const id = $props.id();
</script>

<div class="flex flex-col gap-2">
	<label for={id} class="font-semibold">{label}</label>
	<select
		{...rest}
		{id}
		class="field disabled:bg-canvas disabled:text-muted"
		aria-invalid={error ? true : undefined}
		aria-describedby={error ? `${id}-error` : undefined}
	>
		{#each Object.entries(options) as [key, text] (key)}
			<option value={key} selected={key === value}>{text}</option>
		{/each}
	</select>
	{#if error}<p id="{id}-error" class="font-semibold text-danger">{error}</p>{/if}
</div>
