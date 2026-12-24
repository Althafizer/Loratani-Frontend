import { mergeConfig } from 'vite';
import base from '../vite.config.ts';
import { startBackend } from './backend.ts';
import { ACCOUNTS, PASSWORD } from './data.ts';

// Menang atas isi .env, jadi mode demo tidak pernah menyentuh server online.
process.env.LORATANI_API_URL = await startBackend();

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
