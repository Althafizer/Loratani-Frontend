import { getUsers } from '#lib/server/admin.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const users = await getUsers(event);
	return { users: users.sort((a, b) => a.full_name.localeCompare(b.full_name, 'id')) };
};
