<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	let { label, error, ...rest }: { label: string; error?: string } & HTMLInputAttributes = $props();

	const id = $props.id();
	let visible = $state(false);
</script>

<div class="flex flex-col gap-2">
	<label for={id} class="font-semibold">{label}</label>
	<div class="relative">
		<input
			{...rest}
			{id}
			type={visible ? 'text' : 'password'}
			aria-invalid={error ? true : rest['aria-invalid']}
			aria-describedby={error ? `${id}-error` : undefined}
			class="field pr-[92px]"
		/>
		<button
			type="button"
			onclick={() => (visible = !visible)}
			aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
			class="absolute top-1.5 right-1.5 h-11 rounded-[10px] bg-canvas px-3 text-sm font-semibold text-forest"
		>
			{visible ? 'Tutup' : 'Lihat'}
		</button>
	</div>
	{#if error}<p id="{id}-error" class="text-sm text-danger">{error}</p>{/if}
</div>
