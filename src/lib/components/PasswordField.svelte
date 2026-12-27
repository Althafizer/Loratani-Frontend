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
			class="field pr-28"
		/>
		<button
			type="button"
			onclick={() => (visible = !visible)}
			aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
			class="absolute inset-y-0.5 right-0.5 rounded-[14px] px-4 font-semibold text-forest underline decoration-2 underline-offset-4 hover:bg-selected"
		>
			{visible ? 'Tutup' : 'Lihat'}
		</button>
	</div>
	{#if error}<p id="{id}-error" class="font-semibold text-danger">{error}</p>{/if}
</div>
