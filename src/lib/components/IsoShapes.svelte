<script lang="ts">
	import type { Shape } from '#lib/iso.ts';

	let { shapes }: { shapes: Shape[] } = $props();
</script>

<!-- Urutannya dari belakang ke depan, jadi tidak boleh diurutkan ulang. -->
{#each shapes as { d, fill, stroke, width, opacity, class: name }, i (i)}
	<path {d} fill={fill ?? 'none'} {stroke} stroke-width={width} {opacity} class={name} />
{/each}
