import { mergeConfig } from 'vite';
import base from '../vite.config.ts';
import { startBackend } from './backend.ts';
import { ACCOUNTS, PASSWORD } from './data.ts';

// Menang atas isi .env, jadi mode demo tidak pernah menyentuh server online.
const api = await startBackend();
process.env.LORATANI_API_URL = api;
process.env.LORATANI_DEVICE_URL = new URL('/keadaan', api).href;

export default mergeConfig(base, {
	plugins: [
		{
			name: 'loratani-demo',
			configureServer: () => () => {
				console.log(
					`\n  Mode demo: data contoh di memori, kembali ke awal setiap dijalankan.` +
						`\n  Kata sandi semua akun: ${PASSWORD}` +
						ACCOUNTS.map(({ email, role }) => `\n  - ${email} (${role})`).join('')
				);
			}
		}
	]
});
