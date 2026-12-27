interface Toast {
	id: number;
	text: string;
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
	success(text: string): void {
		clearTimeout(timer);
		current = { id: ++count, text };
		timer = setTimeout(() => (current = undefined), SHOW_MS);
	}
};
