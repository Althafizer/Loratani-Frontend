import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	LORATANI_API_URL: {
		description: 'Alamat API backend Loratani, diakhiri /api',
		schema: (value) =>
			new URL(value || 'https://loratani-api.teknohole.com/api').href.replace(/\/+$/, '')
	},
	LORATANI_DEVICE_URL: {
		description: 'Alamat keadaan terakhir semua alat di sawah',
		schema: (value) => new URL(value || 'https://simulator.rbwtech.io/keadaan').href
	}
});
