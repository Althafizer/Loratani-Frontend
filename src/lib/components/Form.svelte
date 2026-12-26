<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import { enhance } from '$app/forms';
	import { toast } from '#lib/toast.svelte.ts';
	import Alert from './Alert.svelte';

	let {
		children,
		done,
		onsaved,
		...rest
	}: {
		children: Snippet<[sending: boolean]>;
		/** Pesan setelah berhasil, untuk action yang diakhiri dengan pindah halaman. */
		done?: string;
		/** Dipanggil setelah berhasil dan sudah pindah halaman. */
		onsaved?: () => void;
	} & Omit<HTMLFormAttributes, 'children'> = $props();

	let sending = $state(false);
	let unsent = $state(false);
</script>

<!-- Form POST yang mempertahankan isian dan menunjukkan kesalahan pertama bila gagal. -->
<form
	method="POST"
	{...rest}
	use:enhance={() => {
		sending = true;
		unsent = false;
		return async ({ result, update }) => {
			// Tanpa status berarti tidak sampai ke server. Halamannya dipertahankan bersama isiannya.
			if (result.type === 'error' && !result.status) unsent = true;
			else await update({ reset: false });
			sending = false;
			// Pindah ke halaman masuk berarti session habis, jadi datanya tidak tersimpan.
			if (result.type === 'redirect' && result.location !== '/masuk') {
				if (done) toast.success(done);
				onsaved?.();
			}
			await tick();
			document
				.querySelector('main [role="alert"], main [aria-invalid="true"]')
				?.scrollIntoView({ block: 'center' });
		};
	}}
>
	{#if unsent}
		<Alert>
			<b>Belum berhasil.</b> Mungkin sinyalnya lemah. Isian Anda masih ada, coba lagi.
		</Alert>
	{/if}
	{@render children(sending)}
</form>
