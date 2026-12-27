<script lang="ts">
	import { onMount } from 'svelte';
	import { install } from '#lib/install.svelte.ts';
	import Icon from './Icon.svelte';

	/** `terpasang` juga berlaku sebelum halaman hidup, supaya kartunya tidak muncul lalu hilang. */
	let place = $state<'android' | 'iphone' | 'terpasang'>('terpasang');

	onMount(() => {
		if (matchMedia('(display-mode: standalone)').matches) return;
		place = /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'android';
	});

	const STEPS = {
		android: ['Buka menu browser, tiga titik di pojok layar', 'Pilih “Tambahkan ke layar utama”'],
		iphone: ['Tekan tombol Bagikan di Safari', 'Pilih “Tambah ke Layar Utama”']
	};
</script>

<!-- Di laptop hanya muncul bila browsernya bisa memasang; langkah manualnya khusus HP. -->
{#if place !== 'terpasang'}
	<section class={['flex flex-col gap-3 card', !install.available && 'lg:hidden']}>
		<h2 class="text-xl font-bold">Pasang aplikasi Loratani</h2>
		<p>
			Sesudah dipasang, Loratani bisa dibuka langsung dari HP atau komputer, seperti aplikasi lain.
		</p>
		{#if install.available}
			<button
				type="button"
				class="btn-outline"
				onclick={async () => {
					if (await install.ask()) place = 'terpasang';
				}}
			>
				<Icon name="phone" />Pasang sekarang
			</button>
		{:else}
			<ol class="flex list-inside list-decimal flex-col gap-1.5 font-semibold">
				{#each STEPS[place] as step (step)}<li>{step}</li>{/each}
			</ol>
		{/if}
	</section>
{/if}
