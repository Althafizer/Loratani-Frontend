<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import StartGuide from '#lib/components/StartGuide.svelte';
	import TextSize from '#lib/components/TextSize.svelte';
	import { formatDay } from '#lib/date.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let sizing = $state(false);
	const BUTTON =
		'flex min-h-13 min-w-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 text-sm leading-tight font-semibold text-forest hover:bg-selected lg:flex-row lg:gap-2 lg:px-2.5';
</script>

<!-- Pindah tab tidak memuat ulang data, jadi aplikasi yang dibuka lagi besoknya disegarkan di sini. -->
<svelte:document
	onvisibilitychange={() =>
		document.visibilityState === 'visible' && void invalidate('loratani:alat')}
/>
<AiPoll active={data.waiting} />

<header class="@container px-5 pt-2 lg:px-0 lg:pt-7">
	<div class="flex items-center justify-between gap-3">
		<span class="flex items-center lg:hidden"><Logo /></span>
		<span class="hidden text-muted lg:block">{formatDay(data.today)}</span>
		<div class="flex gap-1">
			<button type="button" class={BUTTON} onclick={() => (sizing = true)}>
				<Icon name="text" /><span class="lg:hidden">Huruf</span>
				<span class="max-lg:hidden">Ukuran huruf</span>
			</button>
			<!-- Di laptop Akun ada di menu samping. -->
			<a href={resolve('/(app)/akun')} class={[BUTTON, 'lg:hidden']}>
				<Icon name="account" />Akun
			</a>
		</div>
	</div>
	{#if data.season && data.otherSeason}
		<div
			class="mt-2 mb-3 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-warn-soft px-4 py-1 text-warn-ink"
		>
			<p class="py-2">Yang tampil <b>{data.season.name}</b>, bukan musim sekarang.</p>
			<a href={resolve('/(app)/(tab)')} class="link text-warn-ink">Ke musim sekarang</a>
		</div>
	{/if}
</header>

<Dialog bind:open={sizing} label="Ukuran huruf" sheet>
	<div class="flex flex-col gap-4">
		<h2 class="text-2xl font-bold">Ukuran huruf</h2>
		<p>Pilih yang paling enak dibaca. HP ini akan mengingatnya.</p>
		<TextSize />
		<button type="button" class="btn-primary" onclick={() => (sizing = false)}>Selesai</button>
	</div>
</Dialog>

{#if data.plots.length === 0}
	<StartGuide season={data.season} />
{:else}
	{@render children()}
{/if}
