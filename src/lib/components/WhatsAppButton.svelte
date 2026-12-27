<script lang="ts">
	import Icon from './Icon.svelte';

	let { text }: { text: string } = $props();

	// Setengah emoji di teks saran membuat encodeURIComponent melempar galat.
	const link = $derived(
		`https://wa.me/?text=${encodeURIComponent(text.replace(/\p{Surrogate}/gu, ''))}`
	);

	/** Menu kirim milik HP lebih dulu; bila tidak ada atau gagal, tautan WhatsApp dibuka. */
	async function send(event: MouseEvent): Promise<void> {
		if (!('share' in navigator)) return;
		event.preventDefault();
		try {
			await navigator.share({ text });
		} catch (err) {
			// Dibatalkan sendiri oleh pengguna.
			if (err instanceof DOMException && err.name === 'AbortError') return;
			window.location.href = link;
		}
	}
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- alamat di luar aplikasi -->
<a href={link} target="_blank" rel="noopener noreferrer" class="btn-stack" onclick={send}>
	<Icon name="send" />Kirim ke WhatsApp
</a>
