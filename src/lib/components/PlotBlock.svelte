<script lang="ts">
	import type { Ring } from '#lib/iso.ts';
	import type { PlotLook } from '#lib/paddy.ts';
	import { plotBlock } from '#lib/plot-block.ts';
	import type { PlotStatus } from '#lib/plot.ts';
	import { drawTool, type Tool } from '#lib/tools.ts';
	import IsoShapes from './IsoShapes.svelte';
	import StatusTag from './StatusTag.svelte';
	import ToolLabel from './ToolLabel.svelte';

	let {
		ring,
		look,
		status,
		ph,
		tool
	}: {
		/** Bentuk petak dari `shapeOf`. */
		ring: Ring;
		look: PlotLook;
		/** Tertulis di papan. Kosong untuk gambar contoh. */
		status?: PlotStatus;
		ph?: number;
		/** Benda untuk tindakan yang disarankan, diletakkan di samping petak. */
		tool?: Tool;
	} = $props();

	const block = $derived(plotBlock(ring, look));
	const [x, y] = $derived(block.pole);
</script>

<!--
	Semua isi gambar sudah tertulis di sebelahnya, jadi gambarnya tidak dibacakan. Tingginya bisa
	dibatasi pemakainya lewat `--tinggi`; bantalan atas menjaga papan tidak menutupi petaknya.
-->
<div class="@container bg-stage">
	<div class={['bingkai relative', status && 'berpapan']}>
		<svg
			viewBox="0 0 340 236"
			preserveAspectRatio="xMinYMid"
			class="block w-full"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<g transform="translate(150 161)">
				<IsoShapes shapes={block.shapes} />
				{#if status}
					<path d="M{x} {y}V-136" stroke="#6b4c1f" stroke-width="4" />
					<path d="M{x - 0.8} {y}V-136" stroke="#b98d44" stroke-width="1.4" />
				{/if}
			</g>
			{#if tool}
				<g transform="translate(287 {tool === 'dolomit' ? 172 : 196})scale(1.265)">
					<IsoShapes shapes={drawTool(tool)} />
				</g>
			{/if}
		</svg>
		{#if tool}<div class="nama absolute right-3 bottom-1"><ToolLabel {tool} /></div>{/if}
		{#if status}
			<div class="absolute top-3 right-3 left-3"><StatusTag {status} {ph} /></div>
		{/if}
	</div>
</div>

<style>
	.bingkai {
		--h: min(69.41cqw, var(--tinggi, 100vw));
	}
	svg {
		height: var(--h);
	}
	/* Langit di gambar 23% tingginya, sedangkan papan setinggi 52 px. */
	.berpapan {
		padding-top: max(0px, 52px - var(--h) * 0.23);
	}
	/* Gambar yang dipendekkan menyisakan tempat di kanan untuk nama benda; selebihnya nama di bawahnya. */
	.nama {
		--sisa: calc(100cqw - var(--h) * 1.33 - 20px);
		max-width: max(var(--sisa), (92px - var(--sisa)) * 999);
	}
	svg :global(.glow) {
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		/* Lapisan yang bermasalah berdenyut beberapa kali lalu diam. */
		svg :global(.glow) {
			animation: glow 3s ease-in-out 4;
		}
	}
	@keyframes glow {
		50% {
			opacity: 0.55;
		}
	}
</style>
