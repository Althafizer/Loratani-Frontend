<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import { TONES, type IconName, type Tone } from '#lib/looks.ts';
	import Icon from './Icon.svelte';

	let {
		href,
		icon,
		tone = 'none',
		title,
		note
	}: {
		href: ResolvedPathname;
		icon: IconName;
		tone?: Tone;
		title: string;
		note?: string;
	} = $props();
</script>

<!-- Satu baris menuju halaman lain. Seluruh barisnya bisa dipencet; pasang di dalam `rows`. -->
<a
	{href}
	class="mx-2 my-1 flex min-h-19 items-center gap-3.5 rounded-2xl px-3 py-2.5 hover:bg-selected focus-visible:-outline-offset-3"
>
	<span
		class={['flex size-12 shrink-0 items-center justify-center rounded-2xl', TONES[tone].color]}
	>
		<Icon name={icon} />
	</span>
	<span class="min-w-0 flex-1 leading-snug text-pretty break-words">
		<b class="block text-lg leading-snug">{title}</b>
		{note}
	</span>
	<Icon name="next" class="size-6 text-muted" />
</a>
