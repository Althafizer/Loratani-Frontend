<script lang="ts">
	import { onMount } from 'svelte';
	import type * as Leaflet from 'leaflet';
	import 'leaflet/dist/leaflet.css';
	import { areaM2, formatArea } from '#lib/geo.ts';
	import { cornerMarker, createMap, toLatLng } from '#lib/map.ts';
	import type { Point } from '#lib/types.ts';

	let {
		points = $bindable(),
		others = [],
		editable = false,
		label
	}: {
		points: Point[];
		/** Zona lain di musim yang sama, digambar sebagai patokan. */
		others?: { name: string; points: Point[] }[];
		editable?: boolean;
		label: string;
	} = $props();

	/** Di bawah zoom ini petak sawah belum terlihat, jadi ketukan memperbesar peta. */
	const MIN_DRAW_ZOOM = 15;
	const INDONESIA: Leaflet.LatLngTuple = [-2.5, 118];

	let container: HTMLElement;
	let map = $state.raw<Leaflet.Map>();
	let L: typeof Leaflet;
	let zoom = $state(0);
	let locating = $state(false);
	let problem = $state('');

	const toPoint = ({ lat, lng }: Leaflet.LatLng): Point => [
		Number(lng.toFixed(7)),
		Number(lat.toFixed(7))
	];

	async function start(isGone: () => boolean): Promise<void> {
		try {
			L = await import('leaflet');
		} catch {
			problem = 'Peta gagal dimuat. Periksa koneksi, lalu muat ulang halaman.';
			return;
		}
		if (isGone()) return;

		const created = createMap(L, container, editable);

		for (const other of others) {
			const name = document.createElement('span');
			name.textContent = other.name;
			L.polygon(other.points.map(toLatLng), {
				color: '#ffffff',
				weight: 2,
				dashArray: '6 6',
				fillOpacity: 0.1,
				interactive: false
			})
				.bindTooltip(name, { permanent: true, direction: 'center' })
				.addTo(created);
		}

		const known = points.length > 0 ? points : others.flatMap((other) => other.points);
		if (known.length > 0) {
			created.fitBounds(L.latLngBounds(known.map(toLatLng)), { padding: [30, 30], maxZoom: 19 });
		} else {
			created.setView(INDONESIA, 4);
		}

		zoom = created.getZoom();
		created.on('zoomend', () => (zoom = created.getZoom()));
		if (editable) {
			created.on('click', ({ latlng }) => {
				if (created.getZoom() < MIN_DRAW_ZOOM) {
					created.setView(latlng, Math.min(created.getZoom() + 4, 17));
				} else {
					points = [...points, toPoint(latlng)];
				}
			});
			created.on('locationfound', () => {
				locating = false;
				problem = '';
			});
			created.on('locationerror', ({ code }) => {
				locating = false;
				problem =
					code === 1
						? 'Izin lokasi ditolak. Izinkan di pengaturan browser, atau cari sawah Anda di peta.'
						: 'Lokasi tidak ditemukan. Cari sawah Anda di peta.';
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

<div class="flex flex-col gap-3">
	{#if editable}
		<p class="text-[15px] text-muted">
			{#if zoom < MIN_DRAW_ZOOM}
				Tekan <b>Lokasi saya</b>, atau ketuk peta beberapa kali untuk memperbesar ke sawah Anda.
			{:else if points.length < 3}
				Ketuk tiap sudut sawah secara berurutan, minimal 3 titik.
			{:else}
				Geser titik kuning untuk merapikan batas.
			{/if}
		</p>
	{/if}
	<!-- `isolate` menahan z-index Leaflet agar tidak menutupi menu bawah. -->
	<div
		bind:this={container}
		role="group"
		aria-label={label}
		class={['isolate w-full rounded-[14px] bg-divider', editable ? 'h-[380px]' : 'h-56']}
	></div>
	{#if problem}<p role="status" class="text-sm text-danger">{problem}</p>{/if}
	{#if editable}
		<button type="button" class="btn-outline" disabled={!map || locating} onclick={locate}>
			{locating ? 'Mencari lokasi…' : 'Lokasi saya'}
		</button>
		{#if points.length > 0}
			<div class="grid grid-cols-2 gap-2.5">
				<button type="button" class="btn-outline" onclick={() => (points = points.slice(0, -1))}>
					Hapus titik akhir
				</button>
				<button type="button" class="btn-outline" onclick={() => (points = [])}>
					Gambar ulang
				</button>
			</div>
		{/if}
		<p aria-live="polite" class="font-semibold">
			{points.length} titik{points.length >= 3 ? ` · luas ${formatArea(areaM2(points))}` : ''}
		</p>
	{/if}
</div>
