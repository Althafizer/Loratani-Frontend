<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PeriodForm from '#lib/components/PeriodForm.svelte';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Mulai musim tanam | Loratani</title></svelte:head>

<div class="split">
	<PageHeader
		back={resolve('/(app)/musim')}
		backLabel="Musim tanam"
		title="Mulai musim tanam"
		subtitle="Umur padi dihitung dari tanggal tanam."
	/>

	<main class="flex flex-col gap-4 px-5 pt-2 lg:px-0 lg:pt-7">
		{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
		<PeriodForm
			values={form?.values}
			errors={form?.errors}
			submit="Simpan musim tanam"
			done="Musim tanam disimpan"
		/>
	</main>
</div>
