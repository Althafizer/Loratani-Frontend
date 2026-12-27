<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import AiState from '#lib/components/AiState.svelte';
	import DeviceCard from '#lib/components/DeviceCard.svelte';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhaseFigure from '#lib/components/PhaseFigure.svelte';
	import PhBoard from '#lib/components/PhBoard.svelte';
	import PlantAge from '#lib/components/PlantAge.svelte';
	import PlotScene from '#lib/components/PlotScene.svelte';
	import PrakiraanHujan from '#lib/components/PrakiraanHujan.svelte';
	import Recommendations from '#lib/components/Recommendations.svelte';
	import SpeakButton from '#lib/components/SpeakButton.svelte';
	import WhatsAppButton from '#lib/components/WhatsAppButton.svelte';
	import ZoneMap from '#lib/components/ZoneMap.svelte';
	import {
		ageLabel,
		dailySeries,
		formatNumber,
		freshRecommendations,
		PH_IDEAL,
		PHASE_NOTES,
		PHASES,
		phStatus,
		isMeasured,
		SOIL_FIELDS,
		TOOL_NEEDS
	} from '#lib/condition.ts';
	import { kalimatHujan, type HujanDesa } from '#lib/cuaca.ts';
	import { formatDate } from '#lib/date.ts';
	import { lampOf } from '#lib/device.ts';
	import { cornersOf, formatArea } from '#lib/geo.ts';
	import { STATUS_LOOKS } from '#lib/looks.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import {
		advisedNow,
		canRecord,
		isStale,
		measuredNote,
		plotLook,
		plotSentence,
		plotStatus,
		taskOf,
		waitingNote
	} from '#lib/plot.ts';
	import { shapeOf } from '#lib/plot-shape.ts';
	import { plotMessage, plotSpeech } from '#lib/summary.ts';
	import type { Phase } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const plot = $derived({ ...data.zone, conditions: data.conditions });
	const latest = $derived(data.conditions.at(0));
	const phSeries = $derived(dailySeries(data.conditions, 'ph'));
	const measured = $derived(SOIL_FIELDS.filter(({ key }) => latest && isMeasured(key, latest)));
	const nutrients = $derived(measured.filter(({ unit }) => unit === 'ppm'));
	const climate = $derived(
		measured.filter(({ key }) => key === 'humidity' || key === 'temperature')
	);
	const recordable = $derived(canRecord(plot, data.period, data.today));
	const id = $derived({ id: plot.id });
	const devices = $derived(data.devices ?? []);
	let now = $derived(data.now);
	const todays = $derived(data.conditions.find(({ input_date }) => input_date === data.today));
	/** Angka alat hanya bisa dicatat sekali sehari; sesudahnya server yang memperbaruinya. */
	const fromDevice = $derived(
		recordable && !todays && devices.some(({ usable }) => usable) ? '?alat=1' : ''
	);
	/** Nama alat asal angka catatan terakhir. */
	const source = $derived(
		latest?.device_node_id &&
			(devices.find((device) => device.id === latest.device_node_id)?.name ?? 'alat')
	);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);
	const isMarked = (item: string) => marks.get(item) !== undefined;

	const look = $derived(plotLook(plot, data.period, data.today));
	const stage = $derived(look.growth.stage);
	const task = $derived(taskOf(plot, data.period, data.today, isMarked));
	const status = $derived(plotStatus(plot, data.today));
	const [lead, accent] = $derived(plotSentence(plot.name, status));

	const advised = $derived(advisedNow(data.conditions));
	const items = $derived(advised ? freshRecommendations(advised) : []);
	let rain = $state('');
	const setRain = ([desa]: HujanDesa[]) => (rain = desa ? kalimatHujan(desa.hari) : '');
	const summary = $derived({
		plot,
		season: data.period,
		today: data.today,
		advice: items.filter((item) => !isMarked(item.id)),
		note: waitingNote(plot, (item) => marks.get(item)?.status),
		rain
	});
	/** Tombol kuning hanya satu: mencatat, kecuali ada saran yang menunggu dikerjakan atau diminta. */
	const recordFirst = $derived(task?.measure === true);
	let adviceHeight = $state(0);
	let soilHeight = $state(0);
	/** Selisih yang lebih pendek dari ini dibiarkan; peta melebar di bawah keduanya. */
	const MAX_GAP = 160;
	const mapPlace = $derived(
		Math.abs(soilHeight - adviceHeight) <= MAX_GAP
			? 'bawah'
			: soilHeight > adviceHeight
				? 'kanan'
				: 'kiri'
	);
	const PHASE_LIST = Object.keys(PHASES) as Phase[];
</script>

<svelte:head><title>{plot.name} · Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<DevicePoll active={devices.length > 0} bind:now />
<PageHeader back={resolve(`/(app)?musim=${data.period.id}`)} backLabel="Beranda" />

<!--
	Di HP semuanya satu kolom. Mulai tablet ada dua tumpukan yang tingginya bergantung isinya; peta
	menutup kolom yang lebih pendek, supaya tidak ada ruang kosong yang panjang.
-->
<main
	data-hold={marks.ready ? undefined : true}
	class="flex flex-col gap-5 px-5 md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-6 lg:gap-x-10 lg:px-0"
>
	<div
		bind:clientHeight={adviceHeight}
		class={[
			'max-md:contents md:col-start-2 md:row-start-1 md:flex md:flex-col md:gap-5 md:self-start',
			mapPlace === 'kiri' && 'md:row-span-2'
		]}
	>
		<!-- Tujuan tombol "Lihat caranya" di beranda: nama petak dan sarannya terlihat bersama. -->
		<div id="saran" class="flex scroll-mt-4 flex-col gap-4">
			<div class="flex flex-col gap-1.5">
				<h1
					class={[
						'leading-[1.15] font-bold text-balance break-words',
						lead.length > 30 ? 'text-2xl lg:text-3xl' : 'text-[1.875rem] lg:text-[2.5rem]'
					]}
				>
					<span class="inline-block max-w-full wrap-anywhere">{lead}</span>
					<span class={['inline-block', STATUS_LOOKS[status].ink]}>{accent}.</span>
				</h1>
				<p class="text-muted">
					{#if latest}
						{measuredNote(plot, data.today)}
					{:else if recordable}
						Ukur tanah dan lihat daunnya, lalu catat di sini. Dari catatan itu AI menyusun saran.
					{:else if plot.harvest_date}
						Tidak ada kondisi yang dicatat sampai petak ini dipanen.
					{:else}
						Kondisi bisa dicatat mulai hari tanam, {formatDate(data.period.start_date)}.
					{/if}
				</p>
				{#if latest && recordable && status !== 'lama' && isStale(latest, data.today)}
					<p class="font-semibold text-warn">
						Ukur lagi dulu. Keadaan tanahnya mungkin sudah berubah.
					</p>
				{/if}
			</div>
			{#if recordFirst}
				<a href={resolve(`/(app)/zona/[id]/catat${fromDevice}`, id)} class="btn-primary">
					{fromDevice
						? 'Catat angka dari alat'
						: latest
							? 'Catat hasil ukur'
							: 'Catat kondisi pertama'}
				</a>
				{#if !latest && !fromDevice}<p>{TOOL_NEEDS}</p>{/if}
			{/if}
			<div class="flex flex-wrap gap-2">
				{#if recordable && !recordFirst}
					<a href={resolve('/(app)/zona/[id]/catat', id)} class="btn-stack">
						<Icon name="edit" />Catat kondisi
					</a>
				{/if}
				<WhatsAppButton text={plotMessage(summary)} />
				<SpeakButton text={plotSpeech(summary)} />
			</div>
			<!-- Sesudah panen saran tidak lagi menjadi tugas; isinya tetap ada di riwayat. -->
			{#if latest && !plot.harvest_date}
				<AiState condition={latest} harvested={false} primary={!recordFirst} />
				{#if advised}
					<Recommendations
						{items}
						date={advised.input_date}
						zone={plot}
						{marks}
						primary={!recordFirst && ['ada', 'menunggu'].includes(latest.ai)}
					/>
				{/if}
			{/if}
			{#if data.conditions.some(({ recommendations }) => recommendations.length > 0)}
				<a href={resolve('/(app)/zona/[id]/rekomendasi', id)} class="link self-start">
					Lihat semua saran sebelumnya
				</a>
			{/if}
		</div>
		<div id="alat" class="flex scroll-mt-4 flex-col gap-5 empty:hidden">
			{#each devices as device (device.id)}
				{@const follows = todays?.device_node_id === device.id}
				<DeviceCard {device} {now} numbers={!follows}>
					{#if follows && !device.silent}
						<p>Angka di "Kondisi tanah" diperbarui sendiri dari alat ini.</p>
					{/if}
					<div class="flex flex-wrap items-center gap-x-6">
						{#if device.usable && fromDevice && !recordFirst}
							<a href={resolve('/(app)/zona/[id]/catat?alat=1', id)} class="btn-outline">
								<Icon name="edit" />Catat angka ini
							</a>
						{/if}
						{#if todays}
							<a
								href={resolve('/(app)/zona/[id]/catatan/[catatan]', { ...id, catatan: todays.id })}
								class="link"
							>
								Lihat catatan hari ini
							</a>
						{/if}
						<a href={resolve('/(app)/zona/[id]/alat', id)} class="link">Atur alat</a>
					</div>
				</DeviceCard>
			{/each}
			{#if data.devices && devices.length === 0 && recordable}
				<a
					href={resolve('/(app)/zona/[id]/alat', id)}
					class="flex items-center gap-3.5 card py-4! hover:bg-selected"
				>
					<span
						class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-good-soft text-good-ink"
					>
						<Icon name="device" />
					</span>
					<span class="min-w-0 flex-1 leading-snug">
						<b class="block text-lg leading-snug">Sambungkan alat</b>
						Angka tanah terisi sendiri, tidak perlu diketik.
					</span>
					<Icon name="next" class="size-6 text-muted" />
				</a>
			{/if}
		</div>
		{#if !plot.harvest_date}
			<PrakiraanHujan zones={[plot]} onprakiraan={setRain} />
		{/if}
	</div>
	<div
		bind:clientHeight={soilHeight}
		class={[
			'max-md:contents md:col-start-1 md:row-start-1 md:flex md:flex-col md:gap-5 md:self-start',
			mapPlace === 'kanan' && 'md:row-span-2'
		]}
	>
		<div class="-mx-5 max-md:order-first md:mx-0">
			<div class="overflow-hidden md:rounded-3xl">
				<PlotScene
					ring={shapeOf(plot, 1.8)}
					{look}
					{status}
					ph={latest?.ph}
					tool={task?.tool}
					lamp={lampOf(data.devices)}
				/>
			</div>
			<p class="px-5 pt-2 text-sm text-muted md:px-1">
				{#if stage === 'panen'}
					Gambar sawah setelah panen, bukan foto.
				{:else if stage === 'lahan'}
					Gambar sawah sebelum ditanam, bukan foto.
				{:else}
					Gambar padi umur {look.growth.days} hari, bukan foto.
				{/if}
			</p>
		</div>
		{#if latest}
			<section class="flex flex-col gap-5 card">
				<div>
					<h2 class="text-xl font-bold">Kondisi tanah</h2>
					<p class="text-sm text-muted">
						Dari {source ?? 'catatan Anda'}, {ageLabel(latest.input_date, data.today).toLowerCase()}
					</p>
				</div>
				<div class="flex flex-col gap-3">
					<h3>
						pH (keasaman tanah):
						<b class={phStatus(latest.ph).ok ? 'text-good' : 'text-danger'}>
							{phStatus(latest.ph).label.toLowerCase()}
						</b>
					</h3>
					<PhBoard ph={latest.ph} />
				</div>
				{#if climate.length > 0}
					<dl class="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-divider pt-5">
						{#each climate as { key, label, unit } (key)}
							<div class="flex flex-col justify-between">
								<dt>{label}</dt>
								<dd class="text-2xl font-bold">{formatNumber(latest[key])} {unit}</dd>
							</div>
						{/each}
					</dl>
				{/if}
				{#if nutrients.length > 0}
					<div class="flex flex-col gap-2 border-t border-divider pt-5">
						<h3>Perkiraan hara, zat makanan padi di tanah (ppm)</h3>
						<dl class="grid grid-cols-3 gap-3">
							{#each nutrients as { key, label } (key)}
								<div>
									<dt class="text-sm text-muted">{label}</dt>
									<dd class="text-2xl font-bold">{formatNumber(latest[key])}</dd>
								</div>
							{/each}
						</dl>
						<p class="text-sm text-muted">
							Hanya perkiraan. Jangan dipakai menentukan takaran pupuk.
						</p>
					</div>
				{/if}
			</section>
		{/if}
		{#if latest}
			<section class="flex flex-col gap-3 card max-md:order-1">
				<h2 class="text-xl font-bold">pH (keasaman tanah) sejak tanam</h2>
				<LineChart
					points={phSeries}
					from={[data.period.start_date, phSeries[0].date].sort()[0]}
					to={[plot.harvest_date ?? data.today, phSeries.at(-1)!.date].sort()[1]}
					label="pH tanah"
					ideal={PH_IDEAL}
				/>
				<a href={resolve('/(app)/zona/[id]/riwayat', id)} class="link self-start">
					Lihat semua catatan tanah
				</a>
			</section>
		{/if}
		<section class="flex flex-col gap-3 card max-md:order-2">
			<h2 class="text-xl font-bold">Umur tanaman</h2>
			<PlantAge start={data.period.start_date} harvest={plot.harvest_date} today={data.today} />
			{#if stage !== 'panen' && stage !== 'lahan'}
				<ul class="flex flex-col gap-1.5">
					{#each PHASE_LIST as phase (phase)}
						<li
							class={[
								'flex items-center gap-3 rounded-2xl border-2 py-1.5 pr-3 pl-2 leading-snug',
								phase === stage ? 'border-forest bg-selected' : 'border-transparent'
							]}
						>
							<span class="w-14 shrink-0"><PhaseFigure {phase} /></span>
							<span>
								<b>{PHASES[phase]}{phase === stage ? ' (sekarang)' : ''}</b>
								<span class="block">{PHASE_NOTES[phase]}</span>
							</span>
						</li>
					{/each}
				</ul>
			{/if}
			<p>
				Varietas (jenis padi) {plot.variety}, ditanam {formatDate(data.period.start_date)}.
				{#if latest && latest.phase === stage}
					Fasenya dari catatan Anda.
				{:else if stage !== 'panen' && stage !== 'lahan'}
					Fasenya diperkirakan dari tanggal panen.
				{/if}
			</p>
			<p class="text-sm text-muted">
				{#if stage !== 'panen'}Tinggi padi di gambar mengikuti umur ini.{/if}
				Air dan lapisan tanahnya hanya contoh.
				{#if devices.length > 0}
					Tiang di gambar menandai alat Anda, bukan letak tepatnya.
				{:else if latest && !plot.harvest_date}
					Jarum alat ukur menunjuk pH yang Anda catat; tidak ada alat yang terpasang di petak ini.
				{/if}
			</p>
			<a href={resolve('/(app)/zona/[id]/musim', id)} class="link self-start">
				Atur musim dan panen
			</a>
		</section>
	</div>
	<section
		class={[
			'flex flex-col gap-3 card max-md:order-3 md:row-start-2 md:self-start',
			{ kiri: 'md:col-start-1', kanan: 'md:col-start-2', bawah: 'md:col-span-2' }[mapPlace]
		]}
	>
		<h2 class="text-xl font-bold">Letak petak</h2>
		<!-- Peta menghitung bingkainya sekali, jadi dibuat ulang saat pindah kolom. -->
		{#key mapPlace}
			<ZoneMap points={cornersOf(plot.geojson_data)} label="Peta {plot.name}" />
		{/key}
		{#if plot.description}
			<p class="break-words whitespace-pre-line text-muted">{plot.description}</p>
		{/if}
		<div class="flex flex-wrap items-center justify-between gap-x-4">
			<p>Luas <b>{formatArea(plot.wide_m2)}</b></p>
			<a href={resolve('/(app)/zona/[id]/ubah', id)} class="link">Ubah petak</a>
		</div>
	</section>
</main>
