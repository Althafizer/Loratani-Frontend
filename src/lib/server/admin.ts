import { randomInt } from 'node:crypto';
import { error, type RequestEvent } from '@sveltejs/kit';
import type { Role, User } from '#lib/types.ts';
import { ApiError } from './api.ts';
import { serverProblem } from './messages.ts';
import { userApi } from './session.ts';

type Event = Pick<RequestEvent, 'locals' | 'cookies'>;

export const userPath = (id: string) => `/admin/user/${encodeURIComponent(id)}`;

async function read<T>(event: Event, path: string): Promise<T> {
	try {
		return await userApi<T>(event, path);
	} catch (err) {
		// 403: role di token sudah tidak sama dengan role di database.
		if (err instanceof ApiError && [400, 403, 404].includes(err.status)) {
			error(404, 'Data tidak ditemukan.');
		}
		error(503, serverProblem(err));
	}
}

export const getUsers = (event: Event) => read<User[]>(event, '/admin/user');
export const getUser = (event: Event, id: string) => read<User>(event, userPath(id));

/**
 * Aturan panel: moderator hanya mengurus petani, dan tidak ada yang boleh mengubah akses,
 * mereset, atau menghapus akunnya sendiri.
 */
export function permissions(event: Event, target: User) {
	const { userId, role } = event.locals.session!;
	const self = target.id === userId;
	const manage = role === 'admin' || (role === 'moderator' && (target.role === 'user' || self));
	return { edit: manage, access: manage && !self, role: role === 'admin' && !self };
}

export function isRole(value: string): value is Role {
	return ['admin', 'moderator', 'user'].includes(value);
}

/** Tanpa huruf dan angka yang mudah tertukar, karena sering disalin dengan tangan. */
export function temporaryPassword(): string {
	const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
	return Array.from({ length: 12 }, () => letters[randomInt(letters.length)]).join('');
}

export function adminProblem(err: unknown): string {
	if (err instanceof ApiError && err.status === 404) return 'Akun ini sudah tidak ada.';
	if (err instanceof ApiError && err.status === 403) return 'Anda tidak punya hak untuk ini.';
	return serverProblem(err);
}
