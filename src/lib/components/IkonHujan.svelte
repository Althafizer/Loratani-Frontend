<script lang="ts">
	import type { Hari } from '#lib/cuaca.ts';

	let { jenis }: { jenis: Hari['jenis'] } = $props();
	const TETES = {
		ringan: ['M17 36v5', 'M29 36v5'],
		sedang: ['M14 35v7', 'M24 37v7', 'M34 35v7'],
		lebat: ['M13 34l-3 10', 'M21 34l-3 10', 'M29 34l-3 10', 'M37 34l-3 10']
	};
</script>

<svg
	viewBox="0 0 48 48"
	class="size-11 shrink-0"
	fill="none"
	stroke-linecap="round"
	aria-hidden="true"
>
	{#if jenis === 'tidak'}
		<g stroke="#9a6200" stroke-width="2.5">
			<path d="M18 3v4M5 16h4M8.8 6.8l2.8 2.8M27.2 6.8l-2.8 2.8" />
			<circle cx="18" cy="16" r="7" fill="var(--color-sun)" />
		</g>
	{/if}
	<path
		d="M14 32a8 8 0 0 1-.8-16 11 11 0 0 1 21-1.500 8.800 8.800 0 0 1 .8 17.500z"
		class={jenis === 'tidak' ? 'translate-y-2' : ''}
		fill={jenis === 'lebat' || jenis === 'petir' ? '#5b6f7d' : '#dfe7ec'}
		stroke="#3f5260"
		stroke-width="2.5"
		stroke-linejoin="round"
		stroke-dasharray={jenis === 'kosong' ? '4 5' : undefined}
	/>
	{#if jenis === 'petir'}
		<path
			d="M26 25l-8 11h6l-3 9 10-13h-6l4-7z"
			fill="var(--color-sun)"
			stroke="#3f3200"
			stroke-width="1.800"
			stroke-linejoin="round"
		/>
		<path d="M12 36v6M37 36v6" stroke="#0f5c9c" stroke-width="3.500" />
	{:else if jenis === 'ringan' || jenis === 'sedang' || jenis === 'lebat'}
		<path d={TETES[jenis].join('')} stroke="#0f5c9c" stroke-width="3.500" />
	{/if}
</svg>
