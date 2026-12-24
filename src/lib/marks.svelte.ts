import { onMount } from 'svelte';

export const REASONS = [
	'Sudah dilakukan sebelumnya',
	'Bahan tidak tersedia',
	'Kondisi di sawah berbeda',
	'Alasan lain'
];

export interface Mark {
	status: 'selesai' | 'tidak_relevan';
	reason?: string;
	note?: string;
	/** Waktu ISO. */
	at: string;
}

/**
 * Tanda "Sudah dilakukan" dan "Tidak relevan" per rekomendasi. Backend belum punya tempat untuk
 * ini, jadi disimpan di browser per akun. Saat endpoint-nya ada, cukup ganti isi class ini.
 */
export class Marks {
	#key: string;
	#items = $state.raw<Record<string, Mark>>({});
	/** Baru benar setelah isi browser dibaca. */
	ready = $state(false);

	/** Harus dipanggil saat komponen dibuat. */
	constructor(userId: string) {
		this.#key = `loratani:tindakan:${userId}`;
		onMount(() => {
			this.#items = this.#read();
			this.ready = true;
		});
	}

	#read(): Record<string, Mark> {
		try {
			return (JSON.parse(localStorage.getItem(this.#key) ?? '{}') ?? {}) as Record<string, Mark>;
		} catch {
			return {};
		}
	}

	get(id: string): Mark | undefined {
		return this.#items[id];
	}

	/** Mengembalikan `false` bila browser menolak menyimpan. */
	set(id: string, mark: Mark | undefined): boolean {
		// Dibaca ulang agar tanda dari tab lain tidak tertimpa.
		const next = this.#read();
		if (mark) next[id] = mark;
		else delete next[id];
		try {
			localStorage.setItem(this.#key, JSON.stringify(next));
		} catch {
			return false;
		}
		this.#items = next;
		return true;
	}
}
