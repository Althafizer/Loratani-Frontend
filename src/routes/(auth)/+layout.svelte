<script lang="ts">
	import PlotBlock from '#lib/components/PlotBlock.svelte';
	import { box } from '#lib/iso.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<!-- Di laptop gambar petak mengisi separuh layar; di HP isiannya langsung terlihat. -->
<div class="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
	<div class="hidden bg-stage lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-center">
		<div class="mx-auto w-full max-w-[640px] min-[112rem]:max-w-[960px]">
			<PlotBlock
				ring={box(0, 0, 1, 1.3)}
				look={{
					growth: { stage: 'vegetatif', days: 40, height: 0.75, gold: 0 },
					leaf: '#5F8F32',
					problem: false
				}}
				tool="buku"
			/>
		</div>
	</div>
	<div class="mx-auto flex w-full max-w-[480px] flex-col justify-center lg:py-8">
		{@render children()}
	</div>
</div>
