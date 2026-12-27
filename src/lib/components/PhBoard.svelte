<script lang="ts">
	import { formatNumber, PH_IDEAL, phStatus } from '#lib/condition.ts';
	import { phShare } from '#lib/tools.ts';

	let { ph }: { ph: number } = $props();

	const ok = $derived(phStatus(ph).ok);
	const at = $derived(phShare(ph) * 100);
	const from = phShare(PH_IDEAL.min) * 100;
	const to = phShare(PH_IDEAL.max) * 100;
</script>

<!-- Mistar pH: jarumnya menyatu dengan angka, dan arti tiap daerah tertulis di mistarnya. -->
<div
	role="img"
	aria-label="pH {formatNumber(ph)}, {phStatus(ph).label.toLowerCase()}. Yang baik {formatNumber(
		PH_IDEAL.min
	)} sampai {formatNumber(PH_IDEAL.max)}."
	class="flex flex-col text-sm leading-tight font-semibold"
>
	<div class="relative h-[calc(2.25rem+10px)]">
		<b
			class={[
				'absolute top-0 -translate-x-1/2 rounded-lg px-3 py-1 text-xl leading-7 whitespace-nowrap text-white',
				ok ? 'bg-good' : 'bg-danger'
			]}
			style:left="clamp(2.6rem, {at}%, calc(100% - 2.6rem))"
		>
			pH {formatNumber(ph)}
		</b>
		<svg
			viewBox="0 0 20 14"
			class={['absolute bottom-0 h-3.5 w-5 -translate-x-1/2', ok ? 'fill-good' : 'fill-danger']}
			style:left="clamp(10px, {at}%, calc(100% - 10px))"
			aria-hidden="true"
		>
			<path d="M0 0h20L10 14z" />
		</svg>
	</div>
	<div class="flex overflow-hidden rounded-xl text-center">
		<span class="grid flex-1 place-items-center bg-danger-soft p-1.5 text-danger-ink">
			Terlalu asam
		</span>
		<span class="bg-good py-2 text-white" style:width="{to - from}%">
			<b class="block">Baik</b>{formatNumber(PH_IDEAL.min)}–{formatNumber(PH_IDEAL.max)}
		</span>
		<span class="grid flex-1 place-items-center bg-danger-soft p-1.5 text-danger-ink">
			Terlalu basa
		</span>
	</div>
</div>
