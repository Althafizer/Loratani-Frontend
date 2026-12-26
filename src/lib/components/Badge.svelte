<script lang="ts">
	import type { Snippet } from 'svelte';
	import { TONES, type IconName, type Tone } from '#lib/looks.ts';
	import Icon from './Icon.svelte';

	let { tone, icon, children }: { tone: Tone; icon?: IconName; children: Snippet } = $props();
</script>

<!-- Tiga lapis: warna, ikon, dan kata. Untuk status di dalam teks atau daftar. -->
<span
	class={[
		'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg py-1 pr-2.5 pl-2 text-sm leading-tight font-semibold',
		TONES[tone].color
	]}
>
	<Icon name={icon ?? TONES[tone].icon} class="size-5" />
	{@render children()}
</span>
