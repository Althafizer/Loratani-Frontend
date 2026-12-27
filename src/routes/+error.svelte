<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';

	const lost = $derived(page.status === 404);
</script>

<svelte:head><title>Terjadi masalah | Loratani</title></svelte:head>

<main
	class="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-4 px-5 text-center"
>
	<span class="flex size-20 items-center justify-center rounded-3xl bg-warn-soft text-warn-ink">
		<Icon name={lost ? 'unknown' : 'warn'} class="size-11" />
	</span>
	<h1 class="text-3xl font-bold">
		{lost ? 'Halaman ini tidak ada' : 'Belum bisa dibuka'}
	</h1>
	<p>
		{#if lost}
			Mungkin sudah dihapus, atau alamatnya salah.
		{:else}
			{page.status === 503 ? page.error?.message : 'Ada masalah di aplikasi.'} Tunggu sebentar, lalu coba
			lagi.
		{/if}
	</p>
	{#if !lost}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- memuat ulang halaman ini -->
		<a href={page.url.href} data-sveltekit-reload class="mt-2 btn-primary">Coba lagi</a>
	{/if}
	<a
		href={resolve('/(app)/(tab)')}
		data-sveltekit-reload
		class={lost ? 'mt-2 btn-primary' : 'btn-outline'}
	>
		<Icon name="home" />Ke Beranda
	</a>
</main>
