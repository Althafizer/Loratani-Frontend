<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatNumber, isMeasured, phStatus } from '#lib/condition.ts';
	import { sinceLabel, urgentProblem, type Device } from '#lib/device.ts';
	import { TONES, type Tone } from '#lib/looks.ts';
	import type { Zone } from '#lib/types.ts';
	import Icon from './Icon.svelte';

	let { device, zone, now }: { device: Device; zone: Zone; now: number } = $props();

	const problem = $derived(urgentProblem(device));
	const tone = $derived<Tone>(
		problem ? (problem.level === 'kritis' ? 'danger' : 'warn') : device.unknown ? 'none' : 'good'
	);
	const soil = $derived(device.silent ? null : device.soil);
</script>

<!-- Satu alat dalam daftar ringkas di beranda. Seluruh barisnya bisa dipencet. -->
<a
	href={resolve(problem ? '/(app)/zona/[id]/alat' : '/(app)/zona/[id]#alat', { id: zone.id })}
	class="mx-2 my-1 flex min-h-19 items-center gap-3.5 rounded-2xl px-3 py-2.5 hover:bg-selected focus-visible:-outline-offset-3"
>
	<span
		class={['flex size-12 shrink-0 items-center justify-center rounded-2xl', TONES[tone].color]}
	>
		<Icon name={problem ? 'warn' : 'device'} />
	</span>
	<span class="flex min-w-0 flex-1 flex-col gap-0.5 leading-snug break-words">
		<span><b class="text-lg leading-snug">{device.name}</b> di {zone.name}</span>
		<span
			class={[
				'font-semibold',
				{ danger: 'text-danger', warn: 'text-warn', good: 'text-good', none: 'text-muted' }[tone]
			]}
		>
			{#if problem}
				{problem.title}
			{:else if device.unknown}
				Keadaannya belum bisa dibaca
			{:else if device.at}
				Mengirim angka {sinceLabel(device.at, now)}
			{/if}
		</span>
		{#if soil}
			<span class="flex flex-wrap gap-x-3">
				<span>pH {formatNumber(soil.ph)}, {phStatus(soil.ph).label.toLowerCase()}</span>
				{#if isMeasured('humidity', soil)}
					<span class="whitespace-nowrap">lembap {formatNumber(soil.humidity)}%</span>
				{/if}
				{#if isMeasured('temperature', soil)}
					<span class="whitespace-nowrap">{formatNumber(soil.temperature)} °C</span>
				{/if}
			</span>
		{/if}
	</span>
	<Icon name="next" class="size-6 text-muted" />
</a>
