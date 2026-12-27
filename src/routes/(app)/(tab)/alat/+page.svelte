<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import DeviceCard from '#lib/components/DeviceCard.svelte';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LinkRow from '#lib/components/LinkRow.svelte';
	import { devicesSummary, urgentProblem } from '#lib/device.ts';
	import { canRecord } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const growing = $derived(data.plots.filter(({ harvest_date }) => !harvest_date));
	/** Alat yang bermasalah di atas. */
	const devices = $derived(
		growing
			.flatMap((plot) => (plot.devices ?? []).map((device) => ({ plot, device })))
			.toSorted((a, b) => Number(!urgentProblem(a.device)) - Number(!urgentProblem(b.device)))
	);
	const without = $derived(growing.filter((plot) => plot.devices?.length === 0));
	const summary = $derived(devicesSummary(growing.map((plot) => plot.devices)));
	let now = $derived(data.now);
</script>

<svelte:head><title>Alat | Loratani</title></svelte:head>
<DevicePoll active={devices.length > 0} bind:now />

<main class="flex flex-col gap-5 px-5 pt-1 lg:gap-7 lg:px-0">
	<div>
		<h1 class="text-3xl font-bold lg:text-4xl">Alat di sawah</h1>
		{#if growing.length > 0}
			<p class={summary.tone === 'warn' ? 'font-semibold text-warn' : 'text-muted'}>
				{summary.text}.
			</p>
		{/if}
	</div>
	{#if growing.length === 0}
		<p class="card">Semua petak di musim ini sudah dipanen, jadi tidak ada alat yang dipantau.</p>
	{:else if growing.some((plot) => !plot.devices)}
		<Alert>Sebagian daftar alat belum bisa dibuka. Coba lagi beberapa saat lagi.</Alert>
	{/if}

	{#if devices.length > 0}
		<div class="grid gap-5 md:grid-cols-2 md:items-start lg:gap-7">
			{#each devices as { plot, device } (device.id)}
				{@const todays = plot.conditions.find(({ input_date }) => input_date === data.today)}
				{@const follows = todays?.device_node_id === device.id}
				<DeviceCard {device} {now} place={plot.name} full>
					{#if follows && !device.silent}
						<p>Angka ini masuk sendiri ke catatan hari ini.</p>
					{/if}
					<div class="flex flex-wrap items-center gap-x-6">
						<!-- Angka alat hanya bisa dicatat sekali sehari; sesudahnya server yang memperbaruinya. -->
						{#if todays}
							<a
								href={resolve('/(app)/zona/[id]/catatan/[catatan]', {
									id: plot.id,
									catatan: todays.id
								})}
								class="link"
							>
								Lihat catatan hari ini
							</a>
						{:else if device.usable && data.season && canRecord(plot, data.season, data.today)}
							<a
								href={resolve('/(app)/zona/[id]/catat?alat=1', { id: plot.id })}
								class="btn-outline"
							>
								<Icon name="edit" />Catat angka ini
							</a>
						{/if}
						<a href={resolve('/(app)/zona/[id]/alat', { id: plot.id })} class="link">
							Lepas atau ganti alat
						</a>
					</div>
				</DeviceCard>
			{/each}
		</div>
	{/if}
	{#if without.length > 0}
		<section class="flex flex-col gap-2.5" aria-labelledby="tanpa-alat">
			<div>
				<h2 id="tanpa-alat" class="text-xl font-bold">Petak tanpa alat</h2>
				<p>Dengan alat, angka tanah terisi sendiri dan tidak perlu diketik.</p>
			</div>
			<ul class="rows">
				{#each without as plot (plot.id)}
					<li>
						<LinkRow
							href={resolve('/(app)/zona/[id]/alat', { id: plot.id })}
							icon="add"
							title={plot.name}
							note="Sambungkan alat"
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>
