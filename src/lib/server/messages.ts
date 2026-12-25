import { ApiError } from './api.ts';

/** Pesan untuk pengguna saat kegagalan bukan karena isian mereka. */
export function serverProblem(err: unknown): string {
	if (!(err instanceof ApiError)) throw err;
	console.error(`Backend gagal (${err.status} ${err.code ?? '-'}): ${err.message}`);
	return err.status === 0
		? 'Server Loratani tidak bisa dihubungi. Periksa koneksi, lalu coba lagi.'
		: 'Server Loratani sedang bermasalah. Coba lagi beberapa saat lagi.';
}
