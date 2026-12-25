<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
</script>

<svelte:head><title>Terjadi masalah · Loratani</title></svelte:head>

<main class="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-4 px-6 text-center">
	<h1 class="text-3xl font-bold">
		{page.status === 404 ? 'Halaman tidak ditemukan' : 'Terjadi masalah'}
	</h1>
	{#if page.status !== 404}
		<p class="text-muted">
			{page.status === 503 ? page.error?.message : 'Coba lagi beberapa saat lagi.'}
		</p>
	{/if}
	<a href={resolve('/(app)')} data-sveltekit-reload class="mt-2 btn-primary">Ke Beranda</a>
</main>
