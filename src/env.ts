import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	LORATANI_API_URL: {
		description: 'Alamat API backend Loratani, diakhiri /api',
		schema: (value) =>
			new URL(value || 'https://loratani-api.teknohole.com/api').href.replace(/\/+$/, '')
	}
});
