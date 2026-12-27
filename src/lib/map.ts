import type * as Leaflet from 'leaflet';
import type { Point } from './types.ts';

export const toLatLng = ([lng, lat]: Point): Leaflet.LatLngTuple => [lat, lng];

/** Peta citra satelit. Peta yang tidak interaktif tidak menahan geseran halaman di HP. */
export function createMap(
	L: typeof Leaflet,
	container: HTMLElement,
	interactive: boolean
): Leaflet.Map {
	const map = L.map(container, {
		doubleClickZoom: false,
		zoomControl: false,
		...(!interactive && {
			dragging: false,
			touchZoom: false,
			scrollWheelZoom: false,
			boxZoom: false,
			keyboard: false
		})
	});
	if (interactive) {
		L.control.zoom({ zoomInTitle: 'Perbesar peta', zoomOutTitle: 'Perkecil peta' }).addTo(map);
	}
	// Garis petak hanya untuk mata; keterangannya tertulis di sekitar peta.
	map.getPane('overlayPane')!.ariaHidden = 'true';
	map.attributionControl.setPrefix(false);
	// Leaflet hanya mengikuti ukuran jendela, padahal wadahnya bisa berubah tinggi sendiri.
	const resized = new ResizeObserver(() => map.invalidateSize());
	resized.observe(container);
	map.on('unload', () => resized.disconnect());
	L.tileLayer(
		'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
		{
			// Citra untuk sawah di Indonesia umumnya berhenti di zoom 18.
			maxNativeZoom: 18,
			maxZoom: 20,
			attribution: 'Citra © Esri, Maxar, Earthstar Geographics'
		}
	).addTo(map);
	return map;
}

/** Titik kuning yang bisa digeser. */
export function cornerMarker(L: typeof Leaflet, point: Point, title: string): Leaflet.Marker {
	return L.marker(toLatLng(point), {
		draggable: true,
		keyboard: false,
		title,
		icon: L.divIcon({
			className: '',
			iconSize: [52, 52],
			html: '<span class="m-4 block size-5 rounded-full border-4 border-forest bg-sun shadow"></span>'
		})
	});
}

/**
 * Nama petak yang bertumpuk digeser ke atas atau ke bawah sampai terbaca. Dipanggil lagi tiap kali
 * besar petanya berubah.
 */
export function spreadLabels(
	L: typeof Leaflet,
	map: Leaflet.Map,
	labels: Leaflet.Tooltip[],
	crosshair: boolean
): void {
	const middle = map.getSize().divideBy(2);
	const placed = crosshair ? [{ x: middle.x, y: middle.y, w: 40, h: 24 }] : [];
	for (const label of labels) {
		const { x, y } = map.latLngToContainerPoint(label.getLatLng()!);
		const { offsetWidth: w, offsetHeight: h } = label.getElement()!;
		const isFree = (dy: number) =>
			placed.every(
				(other) =>
					Math.abs(other.x - x) >= (other.w + w) / 2 + 4 ||
					Math.abs(other.y - y - dy) >= (other.h + h) / 2 + 4
			);
		const step = h + 4;
		const dy = [0, 1, -1, 2, -2, 3, -3].map((n) => n * step).find(isFree) ?? 0;
		placed.push({ x, y: y + dy, w, h });
		label.options.offset = L.point(0, dy);
		label.update();
	}
}
