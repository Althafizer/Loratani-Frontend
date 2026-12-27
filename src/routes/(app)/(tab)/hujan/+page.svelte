<script lang="ts">
	import PrakiraanHujan from '#lib/components/PrakiraanHujan.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const growing = $derived(data.plots.filter(({ harvest_date }) => !harvest_date));
</script>

<svelte:head><title>Hujan | Loratani</title></svelte:head>

<main class="flex flex-col gap-5 px-5 pt-1 lg:gap-7 lg:px-0">
	<h1 id="judul-hujan" class="text-3xl font-bold lg:text-4xl">Prakiraan hujan</h1>
	{#if growing.length > 0}
		<PrakiraanHujan zones={growing} />
	{:else}
		<p class="card">
			Semua petak di musim ini sudah dipanen. Prakiraan hujan tampil lagi di musim tanam berikutnya.
		</p>
	{/if}
</main>
