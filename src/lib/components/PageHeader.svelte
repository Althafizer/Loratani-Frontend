<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import Icon from './Icon.svelte';

	let {
		back,
		backLabel,
		title,
		subtitle
	}: {
		back: ResolvedPathname;
		backLabel: string;
		/** Kosong bila halaman menulis judulnya sendiri. */
		title?: string;
		subtitle?: string;
	} = $props();
</script>

<header class="flex flex-col gap-3 px-5 pt-3 pb-2 lg:px-0 lg:pt-7">
	<a
		href={back}
		class="flex min-h-13 max-w-full items-center gap-1.5 self-start rounded-2xl border border-line-strong bg-white pr-5 pl-3 font-semibold text-forest hover:bg-selected"
	>
		<Icon name="back" /><span class="truncate">{backLabel}</span>
	</a>
	{#if title}
		<h1 class="pt-1 text-3xl font-bold break-words">{title}</h1>
	{/if}
	{#if subtitle}<p class="text-sm break-words text-muted">{subtitle}</p>{/if}
</header>
