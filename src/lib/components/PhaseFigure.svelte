<script lang="ts">
	import { drawPaddy, type Growth } from '#lib/paddy.ts';
	import type { Phase } from '#lib/types.ts';
	import IsoShapes from './IsoShapes.svelte';

	let { phase, leaf = '#5F8F32' }: { phase: Phase; leaf?: string } = $props();

	const GROWTH: Record<Phase, Growth> = {
		vegetatif: { stage: 'vegetatif', days: 30, height: 0.66, gold: 0 },
		generatif: { stage: 'generatif', days: 65, height: 1, gold: 0 },
		pemasakan: { stage: 'pemasakan', days: 100, height: 0.96, gold: 0.8 }
	};
	const shapes = $derived(
		drawPaddy(
			[[[0, 0]]],
			0,
			{ height: 62, width: 22, large: true },
			{ growth: GROWTH[phase], leaf }
		)
	);
</script>

<!-- Serumpun padi pada satu fase. Nama fasenya selalu ditulis di sampingnya. -->
<svg
	viewBox="-34 -74 68 82"
	class="block w-full"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<ellipse cx="0" cy="0" rx="21" ry="7" fill="#7a5836" />
	<ellipse cx="0" cy="-1.5" rx="18" ry="5" fill="#8f6d49" />
	<IsoShapes {shapes} />
</svg>

<style>
	svg :global(.grain) {
		stroke-dasharray: 0 3.2;
	}
</style>
