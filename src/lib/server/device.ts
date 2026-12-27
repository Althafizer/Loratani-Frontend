import type { RequestEvent } from '@sveltejs/kit';
import { LORATANI_DEVICE_URL } from '$app/env/private';
import { deviceOf, type Device, type DeviceState, type Guides } from '#lib/device.ts';
import type { DeviceNode } from '#lib/types.ts';
import { ApiError } from './api.ts';
import { zonePath } from './farm.ts';
import guides from './masalah.json' with { type: 'json' };
import { userApi } from './session.ts';

/** Halaman tidak boleh lama menunggu alat; catatan petani lebih penting. */
const TIMEOUT_MS = 2500;
const KEEP_MS = 5000;
const RETRY_MS = 30_000;

/**
 * shortcut: dibaca dari layanan simulator, karena backend belum menyimpan kiriman alat. Ganti
 * dengan endpoint backend bila sudah ada; bentuk `DeviceState` satu-satunya yang ikut berubah.
 */
async function fetchState(): Promise<DeviceState | null> {
	try {
		const response = await fetch(LORATANI_DEVICE_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
		const state = (await response.json()) as DeviceState | null;
		if (
			response.ok &&
			Array.isArray(state?.master?.masalah) &&
			state.nodes?.every((node) => Array.isArray(node?.masalah))
		) {
			return state;
		}
		console.error(`Keadaan alat tidak bisa dibaca (${response.status})`);
	} catch (err) {
		console.error('Keadaan alat tidak bisa dibaca', err);
	}
	return null;
}

let latest: { until: number; state: Promise<DeviceState | null> } | undefined;

/** Satu bacaan dipakai bersama semua petak dan pengguna selama beberapa detik. */
function readState(): Promise<DeviceState | null> {
	if (latest && Date.now() < latest.until) return latest.state;
	const reading = { until: Infinity, state: fetchState() };
	latest = reading;
	void reading.state.then((state) => {
		reading.until = Date.now() + (state ? KEEP_MS : RETRY_MS);
	});
	return reading.state;
}

type Event = Pick<RequestEvent, 'locals' | 'cookies'>;

/** Tanpa daftar alat halaman tetap berguna, jadi kegagalannya hanya dicatat. */
async function readNodes(event: Event, path: string): Promise<DeviceNode[] | null> {
	try {
		return (await userApi<DeviceNode[] | null>(event, path)) ?? [];
	} catch (err) {
		if (!(err instanceof ApiError)) throw err;
		console.error(`Daftar alat gagal dibaca (${err.status}): ${err.message}`);
		return null;
	}
}

export const devicePath = (zoneId: string) => `${zonePath(zoneId)}/device-node`;

/** Alat di satu petak; `null` bila daftarnya tidak bisa dibaca. */
export async function getDevices(event: Event, zoneId: string): Promise<Device[] | null> {
	return withState(await readNodes(event, devicePath(zoneId)));
}

/** Semua alat yang terdaftar. */
export async function getAllDevices(event: Event): Promise<Device[] | null> {
	return withState(await readNodes(event, '/device-nodes'));
}

async function withState(nodes: DeviceNode[] | null): Promise<Device[] | null> {
	if (!nodes?.length) return nodes && [];
	const state = await readState();
	return nodes.map((node) => deviceOf(node, state, guides as Guides, Date.now()));
}
