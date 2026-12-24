<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import { enhance } from '$app/forms';
	import { toast } from '#lib/toast.svelte.ts';

	let {
		children,
		done,
		...rest
	}: {
		children: Snippet<[sending: boolean]>;
		/** Pesan setelah berhasil, untuk action yang diakhiri dengan pindah halaman. */
		done?: string;
	} & Omit<HTMLFormAttributes, 'children'> = $props();

	let sending = $state(false);
</script>

<!-- Form POST yang mempertahankan isian dan menunjukkan kesalahan pertama bila gagal. -->
<form
	method="POST"
	{...rest}
	use:enhance={() => {
		sending = true;
		return async ({ result, update }) => {
			await update({ reset: false });
			sending = false;
			// Pindah ke halaman masuk berarti session habis, jadi datanya tidak tersimpan.
			if (done && result.type === 'redirect' && result.location !== '/masuk') toast.success(done);
			await tick();
			document
				.querySelector('main [role="alert"], main [aria-invalid="true"]')
				?.scrollIntoView({ block: 'center' });
		};
	}}
>
	{@render children(sending)}
</form>
