<script lang="ts">
	import { onMount } from 'svelte';

	/** Nama simpanan yang sama dibaca di app.html sebelum halaman digambar. */
	const KEY = 'loratani:huruf';
	const SIZES = [
		{ label: 'Biasa', value: '100%', sample: 'text-[22px]' },
		{ label: 'Besar', value: '115%', sample: 'text-[27px]' },
		{ label: 'Sangat besar', value: '130%', sample: 'text-[32px]' }
	];

	let chosen = $state('');
	let forgotten = $state(false);

	onMount(() => (chosen = document.documentElement.style.fontSize || SIZES[0].value));

	function choose(value: string): void {
		chosen = document.documentElement.style.fontSize = value;
		try {
			localStorage.setItem(KEY, value);
			forgotten = false;
		} catch {
			forgotten = true;
		}
	}
</script>

<div class="flex flex-col gap-3">
	<div role="group" aria-label="Ukuran huruf" class="grid grid-cols-3 gap-2">
		{#each SIZES as { label, value, sample } (value)}
			<button
				type="button"
				aria-pressed={chosen === value}
				onclick={() => choose(value)}
				class="toggle min-h-24 flex-col justify-end gap-1.5 px-1.5 pb-3"
			>
				<span class={['leading-none font-bold', sample]} aria-hidden="true">A</span>
				{label}
			</button>
		{/each}
	</div>
	{#if forgotten}
		<p role="status" class="text-warn">
			HP ini menolak mengingat pilihan Anda. Ukurannya kembali biasa bila aplikasi dibuka lagi.
		</p>
	{/if}
</div>
