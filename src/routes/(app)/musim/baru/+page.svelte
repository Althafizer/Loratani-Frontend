<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PeriodForm from '#lib/components/PeriodForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Mulai musim tanam · Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)')} backLabel="Beranda" title="Mulai musim tanam" />

<main class="flex flex-col gap-[18px] p-5">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	<PeriodForm
		values={form?.values}
		errors={form?.errors}
		submit="Simpan musim tanam"
		done="Musim tanam disimpan"
	/>
</main>
