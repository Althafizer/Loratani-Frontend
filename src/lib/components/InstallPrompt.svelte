<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { install } from '#lib/install.svelte.ts';

	const KEY = 'loratani:pasang-nanti';
	const WAIT_MS = 14 * 24 * 60 * 60 * 1000;

	let waiting = $state(true);
	let iphone = $state(false);

	onMount(() => {
		if (matchMedia('(display-mode: standalone)').matches) return;
		try {
			if (Date.now() - Number(localStorage.getItem(KEY)) < WAIT_MS) return;
		} catch {
			// Browser menolak penyimpanan; tawarannya tetap muncul.
		}
		// iPad mengaku sebagai Mac; bedanya layarnya bisa disentuh.
		iphone =
			/iPhone|iPad/.test(navigator.userAgent) ||
			(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
		waiting = false;
	});

	function close() {
		waiting = true;
		try {
			localStorage.setItem(KEY, String(Date.now()));
		} catch {
			// Tidak tersimpan; tawarannya muncul lagi lain kali.
		}
	}
</script>

<!-- Di HP di atas menu bawah, di laptop di pojok kanan. Yang ditolak muncul lagi sesudah dua minggu. -->
{#if !waiting && (install.available || iphone)}
	<section
		aria-label="Pasang aplikasi Loratani"
		transition:fly={{ y: 16, duration: 200 }}
		class="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[1050] mx-auto grid max-w-[440px] grid-cols-[3rem_1fr] gap-x-3.5 gap-y-3.5 rounded-3xl border border-line bg-white p-4 shadow-lg lg:right-6 lg:bottom-6 lg:left-auto lg:mx-0 lg:w-[380px]"
	>
		<img src="/icon-192.png" alt="" width="48" height="48" class="rounded-xl" />
		<div role="status">
			<h2 class="font-bold">Pasang aplikasi Loratani</h2>
			<p class="text-sm text-muted">
				{#if install.available}
					Dibuka langsung dari layar utama, seperti aplikasi lain.
				{:else}
					Tekan tombol Bagikan di browser, lalu pilih “Tambah ke Layar Utama”.
				{/if}
			</p>
		</div>
		<div class="col-span-full flex gap-2">
			{#if install.available}
				<button
					type="button"
					class="btn-primary min-h-13 flex-1 text-base"
					onclick={() => {
						close();
						void install.ask();
					}}
				>
					Pasang
				</button>
			{/if}
			<button type="button" class="btn-plain flex-1 bg-canvas" onclick={close}>
				{install.available ? 'Nanti saja' : 'Mengerti'}
			</button>
		</div>
	</section>
{/if}
