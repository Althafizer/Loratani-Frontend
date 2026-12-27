<script lang="ts">
	import { resolve } from '$app/paths';
	import { ageLabel } from '#lib/condition.ts';
	import { isStale, plotLook, type Plot, type PlotStatus, type Task } from '#lib/plot.ts';
	import { shapeOf } from '#lib/plot-shape.ts';
	import type { Period } from '#lib/types.ts';
	import PlotBlock from './PlotBlock.svelte';

	let {
		plot,
		status,
		task,
		season,
		today
	}: { plot: Plot; status: PlotStatus; task: Task; season: Period; today: string } = $props();

	const latest = $derived(plot.conditions.at(0));
	const look = $derived(plotLook(plot, season, today));
	const age = $derived(latest && `Diukur ${ageLabel(latest.input_date, today).toLowerCase()}.`);
	const stale = $derived(latest !== undefined && isStale(latest, today));
	const href = $derived(
		resolve(task.measure ? '/(app)/zona/[id]/catat' : '/(app)/zona/[id]#saran', { id: plot.id })
	);
	const action = $derived(
		task.measure
			? 'Catat hasil ukur'
			: !task.fromAi
				? 'Buka petak ini'
				: look.problem
					? 'Lihat caranya'
					: 'Lihat sarannya'
	);
</script>

<!-- Tugas terpenting hari ini: satu gambar besar dan satu-satunya tombol kuning di beranda. -->
<article
	class={[
		'relative overflow-hidden rounded-3xl bg-white shadow-card max-md:flex max-md:flex-col md:grid md:grid-cols-[1.25fr_1fr] md:items-center md:bg-stage',
		stale && 'stale'
	]}
>
	<!-- eslint-disable svelte/no-navigation-without-resolve -- sudah lewat resolve() -->
	<!-- Gambarnya ikut bisa dipencet; bagi keyboard dan pembaca layar tombolnya sudah cukup. -->
	<a {href} tabindex="-1" aria-hidden="true" class="gambar held:invisible">
		<PlotBlock ring={shapeOf(plot, 2.2)} {look} {status} ph={latest?.ph} tool={task.tool} />
	</a>
	<div
		class="flex flex-col gap-1.5 px-5 pt-3.5 pb-5 lg:gap-2.5 lg:py-8 lg:pr-10 lg:pl-4 held:invisible"
	>
		<p class="text-xl font-bold break-words">
			{plot.name}
			{#if task.fromAi}<span class="text-base font-normal text-muted">· saran AI</span>{/if}
		</p>
		<h3 class="text-[min(1.5rem,26px)] leading-tight font-bold break-words lg:text-[2rem]">
			{task.title}
		</h3>
		{#if stale}
			<p class="font-semibold text-warn">{age} {task.measure ? '' : 'Ukur lagi dulu.'}</p>
		{/if}
		<a {href} class="mt-2 btn-primary">{action}<span class="sr-only">, {plot.name}</span></a>
		{#if (age && !stale) || look.problem}
			<p class="pt-1 text-sm text-muted">
				{#if !stale}{age}{/if}
				{#if look.problem}Lapisan merah hanya tanda di gambar, bukan warna tanah Anda.{/if}
			</p>
		{/if}
	</div>
	<p class="absolute inset-0 hidden place-items-center text-lg font-semibold held:grid">
		Memuat saran…
	</p>
</article>

<style>
	/*
	 * Di HP gambarnya yang mengalah, supaya tombolnya tetap di atas menu dengan ukuran huruf apa pun.
	 * Yang dikurangkan: jarak dan menu, baris tulisan, dua judul, lalu baris tambahan di kartu ini dan
	 * di kepala halaman (`--di-atas`). Bila sisanya kurang dari 100 px, gambarnya pindah ke bawah
	 * tombol. `svh`, bukan `dvh`, supaya letaknya tidak berubah saat bilah alamat browser tergulung.
	 */
	@media (width < 48rem) {
		article {
			--baris: 0rem;
			--sisa-layar: calc(
				(100svh - 262px - 9.8rem - min(10.2rem, 180px) - var(--baris) - var(--di-atas, 0rem)) * 1.3
			);
			--tinggi: max(100px, var(--sisa-layar));
		}
		/* Browser yang belum mengenal sign() membiarkan gambarnya di atas. */
		.gambar {
			order: calc(-1 * sign(var(--sisa-layar) - 100px));
		}
		.stale {
			--baris: 1.9rem;
		}
	}
</style>
