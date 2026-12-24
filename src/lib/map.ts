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
		...(!interactive && {
			dragging: false,
			touchZoom: false,
			scrollWheelZoom: false,
			boxZoom: false,
			keyboard: false,
			zoomControl: false
		})
	});
	map.attributionControl.setPrefix(false);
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
			iconSize: [40, 40],
			html: '<span class="m-2.5 block size-5 rounded-full border-4 border-forest bg-sun shadow"></span>'
		})
	});
}
