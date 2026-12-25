<script lang="ts">
	import type { ResolvedPathname } from '$app/types';

	let {
		back,
		backLabel,
		title,
		subtitle
	}: { back: ResolvedPathname; backLabel: string; title: string; subtitle?: string } = $props();
</script>

<header class="flex flex-col gap-3 rounded-b-[28px] bg-forest px-5 pt-4 pb-[22px] text-white">
	<a
		href={back}
		class="flex h-11 max-w-full items-center gap-1 self-start rounded-xl bg-forest-light pr-3.5 pl-2 text-[15px] font-medium"
	>
		<svg
			width="22"
			height="22"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2.2"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="shrink-0"
			aria-hidden="true"
		>
			<path d="m15 18-6-6 6-6" />
		</svg><span class="truncate">{backLabel}</span>
	</a>
	<h1 class="text-[30px] leading-tight font-bold break-words">{title}</h1>
	{#if subtitle}<p class="text-[15px] break-words text-forest-soft">{subtitle}</p>{/if}
</header>
