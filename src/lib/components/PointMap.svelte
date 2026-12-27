<script lang="ts">
	import { onMount } from 'svelte';
	import type * as Leaflet from 'leaflet';
	import 'leaflet/dist/leaflet.css';
	import { contains, roundPoint } from '#lib/geo.ts';
	import { cornerMarker, createMap, toLatLng } from '#lib/map.ts';
	import type { Point } from '#lib/types.ts';
	import Icon from './Icon.svelte';

	let { corners, point = $bindable() }: { corners: Point[]; point: Point } = $props();

	let container: HTMLElement;
	let map = $state.raw<Leaflet.Map>();
	let marker: Leaflet.Marker | undefined;
	let problem = $state('');
	let locating = $state(false);

	function move({ lat, lng }: Leaflet.LatLng, outside: string): void {
		const next = roundPoint([lng, lat]);
		const inside = contains(corners, next);
		problem = inside ? '' : outside;
		if (inside) point = next;
		marker?.setLatLng(toLatLng(point));
	}

	async function start(isGone: () => boolean): Promise<void> {
		let L: typeof Leaflet;
		try {
			L = await import('leaflet');
		} catch {
			problem = 'Peta belum bisa dimuat. Titiknya tetap di tempat semula.';
			return;
		}
		if (isGone()) return;

		const created = createMap(L, container, true);
		const shape = L.polygon(corners.map(toLatLng), {
			color: '#f5b800',
			weight: 4,
			fillOpacity: 0.15,
			interactive: false
		}).addTo(created);
		created.fitBounds(shape.getBounds(), {
			paddingTopLeft: [92, 30],
			paddingBottomRight: [30, 30],
			maxZoom: 19
		});

		const outside = 'Titiknya harus di dalam garis kuning.';
		marker = cornerMarker(L, point, 'Titik pengukuran').addTo(created);
		marker.on('dragend', ({ target }) => move((target as Leaflet.Marker).getLatLng(), outside));
		created.on('click', ({ latlng }) => move(latlng, outside));
		created.on('locationfound', ({ latlng }) => {
			locating = false;
			move(latlng, 'Anda sedang di luar petak ini. Ketuk peta untuk memilih titiknya.');
		});
		created.on('locationerror', () => {
			locating = false;
			problem = 'Lokasi HP tidak ditemukan. Ketuk peta untuk memilih titiknya.';
		});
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

	function locate(): void {
		locating = true;
		map?.locate({ enableHighAccuracy: true, timeout: 15_000 });
	}
</script>

<div
	bind:this={container}
	role="group"
	aria-label="Peta tempat ukur"
	class="isolate h-[clamp(14rem,45dvh,22rem)] w-full rounded-2xl bg-divider"
></div>
{#if problem}<p role="status" class="font-semibold text-danger">{problem}</p>{/if}
<button type="button" class="btn-outline" disabled={!map || locating} onclick={locate}>
	<Icon name="pin" />{locating ? 'Mencari lokasi…' : 'Pakai lokasi saya sekarang'}
</button>
