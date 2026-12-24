import { LORATANI_API_URL } from '$app/env/private';

/** Bentuk semua response JSON dari backend. */
interface Envelope<T> {
	success: boolean;
	status: number;
	code: string | null;
	message: string;
	errors: unknown;
	data: T | null;
}

export class ApiError extends Error {
	constructor(
		/** Status HTTP, atau 0 jika backend tidak bisa dihubungi. */
		readonly status: number,
		readonly code: string | null,
		message: string
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export interface ApiOptions {
	method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
	body?: unknown;
	token?: string;
	headers?: Record<string, string>;
}

/** Memanggil backend dan mengembalikan isi `data`. Semua kegagalan menjadi `ApiError`. */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
	const headers: Record<string, string> = { accept: 'application/json', ...options.headers };
	if (options.token) headers.authorization = `Bearer ${options.token}`;
	if (options.body !== undefined) headers['content-type'] = 'application/json';

	let response: Response;
	let envelope: Envelope<T>;
	try {
		response = await fetch(LORATANI_API_URL + path, {
			method: options.method ?? 'GET',
			headers,
			body: options.body === undefined ? undefined : JSON.stringify(options.body),
			signal: AbortSignal.timeout(20_000)
		});
	} catch {
		throw new ApiError(0, null, 'Backend tidak bisa dihubungi');
	}
	try {
		envelope = (await response.json()) as Envelope<T>;
	} catch {
		throw new ApiError(response.ok ? 502 : response.status, null, 'Response backend tidak valid');
	}
	if (!response.ok) throw new ApiError(response.status, envelope.code, envelope.message);
	return envelope.data as T;
}
