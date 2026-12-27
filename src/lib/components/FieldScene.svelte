<script lang="ts">
	import { resolve } from '$app/paths';
	import { daysBetween } from '#lib/date.ts';
	import { fieldScene } from '#lib/field-scene.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { arrangeFields } from '#lib/plot-shape.ts';
	import { plotLook, type Plot, type PlotStatus } from '#lib/plot.ts';
	import type { Lamp } from '#lib/tools.ts';
	import type { Period } from '#lib/types.ts';
	import Icon from './Icon.svelte';
	import IsoShapes from './IsoShapes.svelte';

	let {
		plots,
		season,
		today
	}: {
		plots: { plot: Plot; status: PlotStatus; lamp?: Lamp }[];
		season: Period;
		today: string;
	} = $props();

	/** Lebih dari ini papannya saling menutupi di HP, jadi hanya petak bermasalah yang berpapan. */
	const MAX_SIGNS = 4;
	/** Nama panjang dipotong di papan supaya petaknya tidak tertutup; daftar memuat nama utuh. */
	const MAX_NAME = 12;
	const shorten = (name: string) =>
		[...name].length > MAX_NAME
			? `${[...name]
					.slice(0, MAX_NAME - 1)
					.join('')
					.trim()}…`
			: name;

	const layout = $derived(arrangeFields(plots.map(({ plot }) => plot)));
	const fields = $derived(
		plots.map(({ plot, status, lamp }, i) => {
			const look = plotLook(plot, season, today);
			const signed = plots.length <= MAX_SIGNS || look.problem;
			return {
				...look,
				id: plot.id,
				status,
				lamp,
				ring: layout.rings[i],
				sign: signed ? shorten(plot.name) : ''
			};
		})
	);
	const scene = $derived(fieldScene(fields));
	const byId = $derived(new Map(fields.map((field) => [field.id, field])));
	const caption = $derived.by(() => {
		const days = daysBetween(season.start_date, today);
		const picture = plots.every(({ plot }) => plot.harvest_date)
			? 'Gambar sawah setelah panen'
			: days < 0
				? 'Gambar sawah sebelum ditanam'
				: `Gambar padi umur ${days} hari`;
		return [
			`${picture}, bukan foto.`,
			layout.tidied && 'Jarak antarpetak dirapatkan.',
			plots.some(({ lamp }) => lamp) && 'Tiang berlampu menandai petak yang ada alatnya.',
			'Ketuk petak untuk membukanya.',
			scene.signs.length < plots.length && 'Nama petak lain ada di daftar.'
		]
			.filter(Boolean)
			.join(' ');
	});
</script>

<!--
	Nama, keadaan, dan tautan yang sama ada di daftar petak, jadi gambarnya hanya untuk dilihat dan
	dipencet: tidak dibacakan dan tidak ikut urutan Tab.
-->
<div class="@container bg-stage pt-3 pb-4" aria-hidden="true">
	<div class="relative w-full" style:aspect-ratio={scene.ratio}>
		<svg
			viewBox={scene.viewBox}
			class="absolute inset-0 size-full"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<IsoShapes shapes={scene.land} />
			<IsoShapes shapes={scene.village} />
			{#each scene.fields as { id, shapes, hit } (id)}
				<a href={resolve('/(app)/zona/[id]', { id })} tabindex="-1" class="plot">
					<IsoShapes {shapes} />
					<path d={hit} class="hit" />
				</a>
			{/each}
			<IsoShapes shapes={scene.plank} />
			{#each scene.signs as { id, pole } (id)}
				{@const { problem } = byId.get(id)!}
				<path
					d={pole}
					stroke={problem ? '#7a0f13' : '#5b3d22'}
					stroke-width="2.6"
					class={problem ? '' : 'small'}
				/>
			{/each}
		</svg>
		{#each scene.signs as { id, left, top, lean } (id)}
			{@const field = byId.get(id)!}
			{@const look = STATUS_LOOKS[field.status]}
			<a
				href={resolve('/(app)/zona/[id]', { id })}
				tabindex="-1"
				class={[
					'absolute flex min-h-13 min-w-14 flex-col items-center justify-center rounded-xl px-1.5 py-1 text-[15px] leading-tight font-bold whitespace-nowrap shadow-card',
					field.problem ? look.solid : ['small bg-white', look.ink]
				]}
				style:translate="-{lean}% -100%"
				style:left="{left}%"
				style:top="{top}%"
			>
				<Icon name={look.icon} class="size-5" />
				<span class={field.problem ? '' : 'text-ink'}>{field.sign}</span>
			</a>
		{/each}
	</div>
</div>
<p class="px-5 pt-2 text-sm text-muted">
	{caption}
	<span class="sr-only">Keadaan tiap petak tertulis di daftar petak.</span>
</p>

<style>
	/* Ukuran papan tetap, jadi di layar yang lebih sempit dari HP biasa hanya petak bermasalah yang muat. */
	@container (max-width: 339px) {
		.small {
			display: none;
		}
	}
	.hit {
		fill: transparent;
	}
	.plot:hover .hit {
		fill: rgb(255 255 255 / 0.16);
	}
	svg :global(.grain-small) {
		stroke-dasharray: 0 1.9;
	}
	@media (prefers-reduced-motion: no-preference) {
		/* Berdenyut beberapa kali lalu diam, supaya mata menemukan petaknya. */
		svg :global(.halo) {
			animation: halo 1.2s ease-in-out 5 alternate-reverse;
		}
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
	@keyframes halo {
		to {
			opacity: 0.35;
		}
	}
</style>
