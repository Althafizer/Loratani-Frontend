<script lang="ts">
	import { formatNumber } from '#lib/condition.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { STATUS_LABELS, type PlotStatus } from '#lib/plot.ts';
	import Icon from './Icon.svelte';

	let { status, ph }: { status: PlotStatus; ph?: number } = $props();
	const look = $derived(STATUS_LOOKS[status]);
</script>

<!-- Papan keadaan petak di atas gambar. Tiga lapis: warna, ikon, dan kata; angka belakangan. -->
<span
	class={[
		'inline-flex min-h-10 items-center gap-2 rounded-xl py-1.5 pr-3.5 pl-2.5 text-[min(1.0625rem,20px)] leading-tight font-bold',
		look.solid
	]}
>
	<Icon name={look.icon} />
	{STATUS_LABELS[status]}
	{#if ph !== undefined && ['asam', 'basa', 'baik'].includes(status)}
		<span class="text-sm font-medium whitespace-nowrap">pH {formatNumber(ph)}</span>
	{/if}
</span>
