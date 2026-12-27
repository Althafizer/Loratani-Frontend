<script lang="ts">
	import type { Ring } from '#lib/iso.ts';
	import type { PlotLook } from '#lib/paddy.ts';
	import { plotScene, SCENE_WIDTH } from '#lib/plot-scene.ts';
	import type { PlotStatus } from '#lib/plot.ts';
	import { drawMeter, drawTool, type Lamp, type Tool } from '#lib/tools.ts';
	import IsoShapes from './IsoShapes.svelte';
	import StatusTag from './StatusTag.svelte';
	import ToolLabel from './ToolLabel.svelte';

	let {
		ring,
		look,
		status,
		ph,
		tool,
		lamp
	}: {
		/** Bentuk petak dari `shapeOf`. */
		ring: Ring;
		look: PlotLook;
		status: PlotStatus;
		/** pH dari catatan terakhir; kosong berarti jarum alat ukurnya tidak digambar. */
		ph?: number;
		/** Benda untuk tindakan yang disarankan. */
		tool?: Tool;
		/** Lampu tiang alat; kosong bila petaknya tidak punya alat. */
		lamp?: Lamp;
	} = $props();

	const scene = $derived(plotScene(ring, look, lamp));
	const [x, y] = $derived(scene.pole);
</script>

<!-- Isinya tertulis di papan dan di kalimat halaman, jadi gambarnya tidak dibacakan. -->
<div
	class={[
		'relative bg-stage pt-[calc(4.5rem-72px)]',
		tool === 'dolomit' && 'pb-[calc(2.5rem-40px)]'
	]}
>
	<div class="relative">
		<svg
			viewBox="0 0 {SCENE_WIDTH} {scene.height}"
			class="block w-full"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M{x} {y}V28" stroke="#6b4c1f" stroke-width="4" />
			<path d="M{x - 0.8} {y}V28" stroke="#b98d44" stroke-width="1.4" />
			<g transform="translate({scene.shift})"><IsoShapes shapes={scene.shapes} /></g>
			<!-- Alat genggam hanya untuk petak yang diukur sendiri oleh petani. -->
			{#if status !== 'panen' && !lamp}
				<g transform="translate(40 {scene.height - 26})scale(1.2)">
					<IsoShapes shapes={drawMeter(ph)} />
				</g>
			{/if}
			{#if tool && tool !== 'alat'}
				<g
					class="held:invisible"
					transform="translate(316 {scene.height - (tool === 'dolomit' ? 62 : 28)})scale(1.2)"
				>
					<IsoShapes shapes={drawTool(tool)} />
				</g>
			{/if}
		</svg>
		{#if tool}
			<div class="absolute right-3 held:invisible" style:top="{(1 - 43 / scene.height) * 100}%">
				<ToolLabel {tool} />
			</div>
		{/if}
	</div>
	<div class="absolute top-3 right-3 left-3"><StatusTag {status} {ph} /></div>
</div>

<style>
	svg :global(.grain) {
		stroke-dasharray: 0 3.2;
	}
	svg :global(.flat) {
		stroke-linecap: butt;
	}
	@media (prefers-reduced-motion: no-preference) {
		/* Bertahap, supaya HP murah tidak menggambar ulang di setiap bingkai. */
		svg :global(.lamp) {
			animation: lamp 1.6s steps(8) infinite alternate;
		}
	}
	@keyframes lamp {
		to {
			opacity: 0.08;
		}
	}
</style>
