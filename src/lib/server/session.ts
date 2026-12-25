import { redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import type { Profile, Role, User } from '#lib/types.ts';
import { api, ApiError, type ApiOptions } from './api.ts';

const ACCESS_COOKIE = 'lt_access';
const REFRESH_COOKIE = 'lt_refresh';
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;
const EXPIRY_MARGIN_MS = 15_000;
const REFRESH_REUSE_MS = 30_000;

export interface Session {
	token: string;
	userId: string;
	/** Hanya untuk tampilan. Hak akses tetap diperiksa backend. */
	role: Role;
}

export interface LoginResult {
	access_token: string;
	refresh_token: string;
	user: User;
}

interface Claims {
	sub: string;
	role: Role;
	exp: number;
}

/** Membaca isi JWT tanpa memeriksa tanda tangan; backend yang memeriksanya. */
function readClaims(token: string): Claims | null {
	try {
		const claims = JSON.parse(
			Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()
		) as Partial<Claims> | null;
		if (!claims?.sub || !claims.role || !claims.exp) return null;
		return claims as Claims;
	} catch {
		return null;
	}
}

function toSession(token: string): Session | null {
	const claims = readClaims(token);
	return claims && { token, userId: claims.sub, role: claims.role };
}

export function saveSession(cookies: Cookies, login: LoginResult): Session | null {
	const options = { path: '/', sameSite: 'lax', maxAge: REFRESH_MAX_AGE } as const;
	cookies.set(ACCESS_COOKIE, login.access_token, options);
	cookies.set(REFRESH_COOKIE, login.refresh_token, options);
	return toSession(login.access_token);
}

export function clearSession(cookies: Cookies): void {
	cookies.delete(ACCESS_COOKIE, { path: '/' });
	cookies.delete(REFRESH_COOKIE, { path: '/' });
}

/**
 * Backend mencabut refresh token begitu dipakai. Request yang datang bersamaan harus
 * berbagi satu hasil refresh, kalau tidak hanya yang pertama yang berhasil.
 */
const refreshes = new Map<string, Promise<LoginResult>>();

function refresh(token: string): Promise<LoginResult> {
	const running = refreshes.get(token);
	if (running) return running;

	const result = api<LoginResult>('/auth/refresh', {
		method: 'POST',
		body: { refresh_token: token }
	});
	refreshes.set(token, result);
	result.then(
		() => setTimeout(() => refreshes.delete(token), REFRESH_REUSE_MS).unref(),
		() => refreshes.delete(token)
	);
	return result;
}

/** Session dari cookie, diperbarui bila access token hampir habis. */
export async function loadSession(cookies: Cookies): Promise<Session | null> {
	const accessToken = cookies.get(ACCESS_COOKIE);
	const claims = accessToken ? readClaims(accessToken) : null;
	if (accessToken && claims && claims.exp * 1000 > Date.now() + EXPIRY_MARGIN_MS) {
		return toSession(accessToken);
	}

	const refreshToken = cookies.get(REFRESH_COOKIE);
	if (!refreshToken) return null;
	try {
		return saveSession(cookies, await refresh(refreshToken));
	} catch (err) {
		// Cookie sengaja tidak dihapus: request lain mungkin baru saja menyimpan token baru.
		if (err instanceof ApiError && [401, 404].includes(err.status)) return null;
		throw err;
	}
}

/** Memanggil backend sebagai user yang login. Session yang ditolak mengarah ke halaman masuk. */
export async function userApi<T>(
	event: Pick<RequestEvent, 'locals' | 'cookies'>,
	path: string,
	options: Omit<ApiOptions, 'token'> = {}
): Promise<T> {
	const session = event.locals.session;
	if (!session) redirect(303, '/masuk');
	try {
		return await api<T>(path, { ...options, token: session.token });
	} catch (err) {
		if (err instanceof ApiError && err.status === 401) {
			clearSession(event.cookies);
			redirect(303, '/masuk');
		}
		throw err;
	}
}

/**
 * Memanggil `/user/me`. Panggilan pertama memastikan session masih diterima backend;
 * jangan dihapus sebelum ada kesepakatan baru dengan tim backend tentang `/user/me`.
 */
async function profileApi(
	event: Pick<RequestEvent, 'locals' | 'cookies'>,
	options: Pick<ApiOptions, 'method' | 'body'> = {}
): Promise<Profile> {
	await userApi(event, '/periods');
	return userApi<Profile>(event, '/user/me', {
		...options,
		headers: { 'X-User-ID': event.locals.session!.userId }
	});
}

export const getProfile = (event: Pick<RequestEvent, 'locals' | 'cookies'>) => profileApi(event);

export type ProfileChanges = Record<
	'full_name' | 'email' | 'gender' | 'birthday' | 'phone_number' | 'address',
	string
>;

export const updateProfile = (
	event: Pick<RequestEvent, 'locals' | 'cookies'>,
	changes: ProfileChanges
) => profileApi(event, { method: 'PATCH', body: changes });

export async function logout(event: Pick<RequestEvent, 'locals' | 'cookies'>): Promise<void> {
	const refreshToken = event.cookies.get(REFRESH_COOKIE);
	const token = event.locals.session?.token;
	clearSession(event.cookies);
	if (!refreshToken || !token) return;
	try {
		await api('/auth/logout', { method: 'POST', token, body: { refresh_token: refreshToken } });
	} catch (err) {
		// Pengguna tetap keluar di perangkat ini walau backend gagal mencabut token.
		console.error('Gagal mencabut refresh token', err);
	}
}
