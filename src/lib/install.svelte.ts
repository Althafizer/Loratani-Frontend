import { browser } from '$app/env';

/** Tawaran memasang dari Chrome; belum ada di tipe bawaan TypeScript. */
interface InstallPrompt extends Event {
	prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offer = $state.raw<InstallPrompt>();

if (browser) {
	window.addEventListener('beforeinstallprompt', (event) => {
		// Tawarannya ditahan, supaya muncul saat tombol Pasang di kartu tawaran atau halaman Akun ditekan.
		event.preventDefault();
		offer = event as InstallPrompt;
	});
}

/** Memasang aplikasi di layar HP. Diimpor di layout paling luar agar tawarannya tidak terlewat. */
export const install = {
	get available() {
		return offer !== undefined;
	},
	/** Tawaran hanya berlaku sekali. Mengembalikan `true` bila pengguna setuju. */
	async ask(): Promise<boolean> {
		const current = offer;
		offer = undefined;
		return (await current?.prompt())?.outcome === 'accepted';
	}
};
