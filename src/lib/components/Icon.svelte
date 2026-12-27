<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { ICONS, type IconName } from '#lib/looks.ts';

	let { name, class: className = 'size-6' }: { name: IconName; class?: ClassValue } = $props();
</script>

<!-- Selalu didampingi kata, jadi tidak dibacakan. -->
<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2.2"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={['shrink-0', className]}
	aria-hidden="true"
>
	<path d={ICONS[name]} />
</svg>
