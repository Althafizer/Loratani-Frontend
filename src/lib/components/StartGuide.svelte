<script lang="ts">
	import { resolve } from '$app/paths';
	import { box } from '#lib/iso.ts';
	import type { PlotLook } from '#lib/paddy.ts';
	import type { Period } from '#lib/types.ts';
	import PlotBlock from './PlotBlock.svelte';

	/** Kosong bila petani belum punya musim tanam. */
	let { season }: { season?: Period } = $props();

	const guide = $derived(
		season
			? {
					title: 'Sekarang tandai petak sawah Anda.',
					text: `${season.name} belum punya petak. Cukup ketuk sudut-sudut petak Anda di peta.`,
					steps: ['Tandai petak di peta', 'Catat hasil ukur tanah'],
					href: resolve(`/(app)/zona/baru?musim=${season.id}`),
					button: 'Tambah petak'
				}
			: {
					title: 'Mulai dari tanggal tanam.',
					text: 'Loratani menghitung umur padi dari hari tanam, lalu membantu Anda memantau tiap petak.',
					steps: ['Isi tanggal tanam', 'Tandai petak di peta', 'Catat hasil ukur tanah'],
					href: resolve('/(app)/musim/baru'),
					button: 'Mulai musim tanam'
				}
	);
	const EXAMPLE: PlotLook = {
		growth: { stage: 'vegetatif', days: 16, height: 0.44, gold: 0 },
		leaf: '#5F8F32',
		problem: false
	};
</script>

<svelte:head><title>Mulai | Loratani</title></svelte:head>

<!-- Pengganti isi semua tab selama belum ada petak, karena tab mana pun butuh petak dulu. -->
<main class="flex flex-col gap-4 px-5 pt-1 lg:gap-6 lg:px-0 lg:pt-2">
	<h1 class="text-[2rem] leading-[1.15] font-bold lg:text-5xl">{guide.title}</h1>
	<section
		class="overflow-hidden rounded-3xl bg-white shadow-card lg:grid lg:grid-cols-2 lg:items-center"
	>
		<PlotBlock ring={box(0, 0, 1, 1.3)} look={EXAMPLE} tool="buku" />
		<div class="flex flex-col gap-4 p-5 lg:p-8">
			<p>{guide.text}</p>
			<ol class="flex list-inside list-decimal flex-col gap-1.5 font-semibold marker:font-bold">
				{#each guide.steps as step (step)}<li>{step}</li>{/each}
			</ol>
			<a href={guide.href} class="btn-primary">{guide.button}</a>
		</div>
	</section>
</main>
