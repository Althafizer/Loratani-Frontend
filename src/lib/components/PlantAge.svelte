<script lang="ts">
	import { daysBetween, formatDate } from '#lib/date.ts';

	let {
		start,
		harvest,
		today,
		large = false
	}: { start: string; harvest: string | null; today: string; large?: boolean } = $props();

	const days = $derived(daysBetween(start, harvest ?? today));
	const label = $derived(
		harvest
			? `hari · dipanen ${formatDate(harvest)}`
			: days < 0
				? 'hari lagi ditanam'
				: 'hari setelah tanam'
	);
</script>

<p class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
	<span class={['leading-none font-bold', large ? 'text-[4rem]' : 'text-[2.75rem]']}>
		{Math.abs(days)}
	</span>
	<span class={['text-muted', large && 'text-lg']}>{label}</span>
</p>
