<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import DeviceCard from '#lib/components/DeviceCard.svelte';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { formatNumber } from '#lib/condition.ts';
	import { sinceLabel } from '#lib/device.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const zone = $derived(data.zone);
	let now = $derived(data.now);
</script>

<svelte:head><title>Alat {zone.name} · Loratani</title></svelte:head>

<DevicePoll active={!!data.devices} bind:now />
<PageHeader
	back={resolve('/(app)/zona/[id]', { id: zone.id })}
	backLabel={zone.name}
	title="Alat di {zone.name}"
/>

<main class="flex flex-col gap-6 px-5 pt-1 lg:max-w-[44rem] lg:px-0">
	{#if form?.problem}<Alert>{inPlotWords(form.problem)}</Alert>{/if}
	{#if !data.devices || !data.others}
		<Alert>Daftar alat belum bisa dibuka. Coba lagi beberapa saat lagi.</Alert>
	{:else}
		{#each data.devices as device (device.id)}
			<DeviceCard {device} {now} full>
				<Form action="?/lepas" done="Alat dilepas dari petak ini">
					{#snippet children(sending)}
						<input type="hidden" name="device_node_id" value={device.id} />
						<ConfirmDialog
							label="Lepas dari petak ini"
							title="Lepas {device.name}?"
							confirm="Ya, lepas"
							{sending}
						>
							Angka tanah {zone.name} tidak lagi terisi dari alat ini. Catatan yang sudah ada tidak hilang.
						</ConfirmDialog>
					{/snippet}
				</Form>
			</DeviceCard>
		{/each}
		{#if !zone.harvest_date}
			<section class="flex flex-col gap-2.5">
				<h2 class="text-xl font-bold">
					{data.devices.length > 0 ? 'Tambah alat lain' : 'Alat mana yang dipasang di petak ini?'}
					{#if data.others.some(({ simulated }) => simulated)}
						<span class="text-base font-normal text-muted">· data simulasi</span>
					{/if}
				</h2>
				{#if data.others.length === 0}
					<p class="card">Belum ada alat lain yang terdaftar. Hubungi teknisi Loratani.</p>
				{:else}
					<ul class="flex flex-col divide-y divide-divider card py-1!">
						{#each data.others as device (device.id)}
							<li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-4">
								<div class="min-w-0 flex-[1_1_12rem] leading-snug break-words">
									<h3 class="text-lg font-bold">{device.name}</h3>
									{#if device.description}<p>{device.description}</p>{/if}
									<p class="text-sm text-muted">
										{#if device.unknown}
											Keadaannya belum bisa dibaca
										{:else if device.silent || !device.at}
											Tidak mengirim angka
										{:else}
											Mengirim angka {sinceLabel(device.at, now)}{#if device.soil}, pH {formatNumber(
													device.soil.ph
												)}{/if}
										{/if}
									</p>
								</div>
								{#if device.usedIn}
									<p class="font-semibold text-muted">Dipakai di {device.usedIn}</p>
								{:else}
									<Form
										action="?/sambung"
										done="{device.name} tersambung ke {zone.name}"
										class="max-sm:w-full"
									>
										{#snippet children(sending)}
											<input type="hidden" name="device_node_id" value={device.id} />
											<button class="btn-outline sm:px-7" disabled={sending}>
												{sending ? 'Menyambungkan…' : 'Sambungkan'}
												<span class="sr-only">{device.name}</span>
											</button>
										{/snippet}
									</Form>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/if}
	{/if}
</main>
