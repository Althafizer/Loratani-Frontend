interface Toast {
	id: number;
	text: string;
	success: boolean;
}

const SHOW_MS = 4000;

let current = $state.raw<Toast>();
let count = 0;
let timer: ReturnType<typeof setTimeout>;

/** Pesan singkat di bawah layar. Hanya dipanggil di browser; pesan baru mengganti yang lama. */
export const toast = {
	get current() {
		return current;
	},
	success: (text: string) => show(text, true),
	/** Untuk fitur yang belum tersedia, misalnya kontak tim Loratani yang belum ditentukan. */
	comingSoon: () => show('Segera hadir!', false)
};

function show(text: string, success: boolean): void {
	clearTimeout(timer);
	current = { id: ++count, text, success };
	timer = setTimeout(() => (current = undefined), SHOW_MS);
}
