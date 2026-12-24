import type { Role, User } from './types.ts';

export const ROLES: Record<Role, string> = {
	admin: 'Admin',
	moderator: 'Moderator',
	user: 'Petani'
};

export const STATUSES: Record<User['status'], string> = {
	active: 'Aktif',
	inactive: 'Tidak aktif',
	banned: 'Diblokir'
};

export function initialsOf(name: string): string {
	return name
		.split(/[\s-]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => [...word][0].toUpperCase())
		.join('');
}
