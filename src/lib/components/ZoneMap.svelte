<script lang="ts">
	import { onMount } from 'svelte';
	import type * as Leaflet from 'leaflet';
	import 'leaflet/dist/leaflet.css';
	import { areaM2, formatArea } from '#lib/geo.ts';
	import { cornerMarker, createMap, spreadLabels, toLatLng } from '#lib/map.ts';
	import type { Point } from '#lib/types.ts';
	import Icon from './Icon.svelte';

	let {
		points = $bindable(),
		others = [],
		editable = false,
		label
	}: {
		points: Point[];
		/** Petak lain di musim yang sama, digambar sebagai patokan. */
		others?: { name: string; points: Point[] }[];
		editable?: boolean;
		label: string;
	} = $props();

	/** Di bawah zoom ini petak sawah belum terlihat, jadi ketukan memperbesar peta. */
	const MIN_DRAW_ZOOM = 15;
	const INDONESIA: Leaflet.LatLngTuple = [-2.5, 118];

	let container = $state<HTMLElement>();
	let map = $state.raw<Leaflet.Map>();
	let L: typeof Leaflet;
	let zoom = $state(0);
	let locating = $state(false);
	let problem = $state('');

	const toPoint = ({ lat, lng }: Leaflet.LatLng): Point => [
		Number(lng.toFixed(7)),
		Number(lat.toFixed(7))
	];

	function addCorner(on: Leaflet.Map, at: Leaflet.LatLng): void {
		if (on.getZoom() < MIN_DRAW_ZOOM) on.setView(at, Math.min(on.getZoom() + 4, 17));
		else points = [...points, toPoint(at)];
	}

	async function start(isGone: () => boolean): Promise<void> {
		try {
			L = await import('leaflet');
		} catch {
			problem = 'Peta belum bisa dimuat. Periksa sinyal, lalu buka ulang halaman ini.';
			return;
		}
		if (isGone() || !container) return;

		const created = createMap(L, container, editable);
		const labels: Leaflet.Tooltip[] = [];

		// Petak yang batasnya belum ada tidak bisa menjadi patokan, dan membuat Leaflet gagal.
		for (const other of others.filter(({ points }) => points.length > 0)) {
			const name = document.createElement('span');
			name.textContent = other.name;
			const shape = L.polygon(other.points.map(toLatLng), {
				color: '#ffffff',
				weight: 2,
				dashArray: '6 6',
				fillOpacity: 0.1,
				interactive: false
			})
				.bindTooltip(name, { permanent: true, direction: 'center' })
				.addTo(created);
			labels.push(shape.getTooltip()!);
		}

		const known = points.length > 0 ? points : others.flatMap((other) => other.points);
		if (known.length > 0) {
			created.fitBounds(L.latLngBounds(known.map(toLatLng)), {
				// Tombol + dan - di kiri atas tidak boleh menutupi sudut yang bisa digeser.
				paddingTopLeft: [editable && points.length > 0 ? 92 : 30, 30],
				paddingBottomRight: [30, 30],
				maxZoom: 19
			});
		} else {
			created.setView(INDONESIA, 4);
		}

		zoom = created.getZoom();
		spreadLabels(L, created, labels, editable);
		created.on('zoomend', () => {
			zoom = created.getZoom();
			spreadLabels(L, created, labels, editable);
		});
		if (editable) {
			created.on('click', ({ latlng }) => addCorner(created, latlng));
			created.on('locationfound', () => {
				locating = false;
				problem = '';
			});
			created.on('locationerror', ({ code }) => {
				locating = false;
				problem =
					code === 1
						? 'HP belum mengizinkan lokasi. Izinkan dulu, atau cari sawah Anda di peta.'
						: 'Lokasi HP tidak ditemukan. Cari sawah Anda di peta.';
			});
		}
		map = created;
	}

	onMount(() => {
		let gone = false;
		void start(() => gone);
		return () => {
			gone = true;
			map?.remove();
		};
	});

	$effect(() => {
		if (!map) return;
		const corners = points;
		const drawing = L.layerGroup().addTo(map);
		const shape = L.polygon(corners.map(toLatLng), {
			color: '#f5b800',
			weight: 4,
			fillOpacity: 0.25,
			interactive: false
		}).addTo(drawing);

		if (editable) {
			corners.forEach((corner, i) => {
				cornerMarker(L, corner, `Titik ${i + 1}`)
					.on('drag', ({ target }) => {
						const moved = corners.map(toLatLng);
						const { lat, lng } = (target as Leaflet.Marker).getLatLng();
						moved[i] = [lat, lng];
						shape.setLatLngs(moved);
					})
					.on('dragend', ({ target }) => {
						points = corners.with(i, toPoint((target as Leaflet.Marker).getLatLng()));
					})
					.addTo(drawing);
			});
		}
		return () => drawing.remove();
	});

	function locate(): void {
		locating = true;
		map?.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true, timeout: 15_000 });
	}
</script>

<div class={['flex flex-col gap-3', !editable && 'flex-1']}>
	{#if editable}
		<p>
			{#if zoom < MIN_DRAW_ZOOM}
				Tekan <b>Ke lokasi saya</b>, atau ketuk peta beberapa kali sampai sawah Anda terlihat.
			{:else if points.length < 3}
				Ketuk tiap sudut sawah berurutan, minimal 3 sudut. Sulit tepat? Geser peta sampai sudutnya
				di tanda silang, lalu tekan <b>Tandai di tanda silang</b>.
			{:else}
				Bila kurang pas, geser titik kuningnya.
			{/if}
		</p>
	{/if}
	{#if !editable && points.length === 0}
		<p>Batas petak ini belum ditandai di peta.</p>
	{:else}
		<!-- `isolate` menahan z-index Leaflet agar tidak menutupi menu bawah. -->
		<div class={['relative flex flex-col', !editable && 'flex-1']}>
			<div
				bind:this={container}
				role="group"
				aria-label={label}
				aria-describedby={editable ? 'cara-peta' : undefined}
				class={[
					'isolate w-full rounded-2xl bg-divider',
					editable ? 'h-[380px]' : 'min-h-56 flex-1 md:min-h-40'
				]}
			></div>
			{#if editable && map}
				<svg
					viewBox="0 0 48 48"
					class="pointer-events-none absolute top-1/2 left-1/2 size-12 -translate-1/2"
					fill="none"
					stroke-linecap="round"
					aria-hidden="true"
				>
					<path d="M24 4v14M24 30v14M4 24h14M30 24h14" stroke="#14241a" stroke-width="7" />
					<path d="M24 4v14M24 30v14M4 24h14M30 24h14" stroke="#fff" stroke-width="3" />
				</svg>
			{/if}
		</div>
	{/if}
	{#if problem}<p role="status" class="font-semibold text-danger">{problem}</p>{/if}
	{#if editable}
		<p id="cara-peta" class="sr-only">
			Dengan papan ketik, tombol panah menggeser peta, tombol tambah dan kurang mengubah besarnya.
		</p>
		<button
			type="button"
			class="btn-outline"
			disabled={!map}
			onclick={() => addCorner(map!, map!.getCenter())}
		>
			<Icon name={zoom < MIN_DRAW_ZOOM ? 'add' : 'target'} />{zoom < MIN_DRAW_ZOOM
				? 'Perbesar di tanda silang'
				: 'Tandai di tanda silang'}
		</button>
		<p aria-live="polite" class="font-semibold">
			{#if points.length === 0}
				Belum ada sudut yang ditandai
			{:else}
				{points.length} sudut ditandai{points.length >= 3
					? `, luas ${formatArea(areaM2(points))}`
					: ''}
			{/if}
		</p>
		<button type="button" class="btn-outline" disabled={!map || locating} onclick={locate}>
			<Icon name="pin" />{locating ? 'Mencari lokasi…' : 'Ke lokasi saya'}
		</button>
		{#if points.length > 0}
			<div class="grid grid-cols-2 gap-2.5">
				<button
					type="button"
					class="btn-outline px-2.5"
					onclick={() => (points = points.slice(0, -1))}
				>
					Hapus sudut terakhir
				</button>
				<button type="button" class="btn-outline px-2.5" onclick={() => (points = [])}>
					Gambar ulang
				</button>
			</div>
		{/if}
	{/if}
</div>
