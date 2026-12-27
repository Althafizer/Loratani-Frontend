<script lang="ts">
	import { resolve } from '$app/paths';
	import AiPoll from '#lib/components/AiPoll.svelte';
	import DevicePoll from '#lib/components/DevicePoll.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LinkRow from '#lib/components/LinkRow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PhBoard from '#lib/components/PhBoard.svelte';
	import PlotScene from '#lib/components/PlotScene.svelte';
	import SpeakButton from '#lib/components/SpeakButton.svelte';
	import WhatsAppButton from '#lib/components/WhatsAppButton.svelte';
	import ZoneMap from '#lib/components/ZoneMap.svelte';
	import {
		ageLabel,
		dailySeries,
		formatNumber,
		freshRecommendations,
		isMeasured,
		PHASE_NOTES,
		phStatus,
		SOIL_FIELDS,
		TOOL_NEEDS,
		trendWords
	} from '#lib/condition.ts';
	import { hujanZona, kalimatHujan } from '#lib/cuaca.ts';
	import { formatDate } from '#lib/date.ts';
	import { devicesSummary, lampOf } from '#lib/device.ts';
	import { cornersOf, formatArea } from '#lib/geo.ts';
	import { plotTab } from '#lib/links.ts';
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
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const plot = $derived({ ...data.zone, conditions: data.conditions });
	const latest = $derived(data.conditions.at(0));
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
	const advice = $derived(items.filter((item) => !isMarked(item.id)));
	let rain = $state('');
	$effect(() => {
		if (plot.harvest_date) return;
		void hujanZona([plot]).then(([desa]) => (rain = desa ? kalimatHujan(desa.hari) : ''));
	});
	const summary = $derived({
		plot,
		season: data.period,
		today: data.today,
		advice,
		note: waitingNote(plot, (item) => marks.get(item)?.status),
		rain
	});
	/** Tombol kuning hanya satu: mencatat, atau membuka saran yang menunggu dikerjakan. */
	const recordFirst = $derived(task?.measure === true);
	const adviceFirst = $derived(!recordFirst && !plot.harvest_date && advice.length > 0);
	/** Keadaan saran bila tidak ada tombol kuningnya. */
	const adviceRow = $derived.by(() => {
		if (!latest || adviceFirst) return undefined;
		if (plot.harvest_date) return { title: 'Saran lama', note: 'Selama petak ini ditanami' };
		if (latest.ai === 'menunggu')
			return { title: 'AI sedang menyusun saran', note: 'Biasanya kurang dari 2 menit' };
		if (advice.length > 0) return { title: 'Saran', note: advice[0].title };
		if (items.length > 0) return { title: 'Saran', note: 'Semuanya sudah Anda tandai' };
		return latest.ai === 'gagal'
			? { title: 'Saran belum berhasil dibuat', note: 'Buka untuk mencoba lagi' }
			: { title: 'Belum ada saran', note: 'Buka untuk meminta saran AI' };
	});
	const trend = $derived(trendWords(dailySeries(data.conditions, 'ph')));
	const gear = $derived(devicesSummary([data.devices]));
	/** Yang belum punya alat langsung ke tempat menyambungkannya. */
	const gearHref = $derived(
		devices.length > 0
			? resolve(`/(app)/(tab)/alat?musim=${data.period.id}`)
			: resolve('/(app)/zona/[id]/alat', id)
	);
</script>

<svelte:head><title>{plot.name} | Loratani</title></svelte:head>

<AiPoll active={data.waiting} />
<DevicePoll active={devices.length > 0} bind:now />
<PageHeader back={resolve(`/(app)/(tab)/sawah?musim=${data.period.id}`)} backLabel="Sawah" />

<main
	data-hold={marks.ready ? undefined : true}
	class="flex flex-col gap-5 px-5 md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start md:gap-x-6 lg:gap-x-10 lg:px-0"
>
	<div class="flex flex-col gap-5 max-md:contents">
		<div class="-mx-5 md:mx-0">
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
				Air dan lapisan tanahnya hanya contoh.
				{#if devices.length > 0}Tiang alatnya bukan letak yang tepat.{/if}
			</p>
		</div>
		{#if latest}
			<section class="flex flex-col gap-5 card max-md:order-1">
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
	</div>

	<div class="flex flex-col gap-5 max-md:contents">
		<div class="flex flex-col gap-4">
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
			<!-- Tujuan alamat lama `#saran`. -->
			<div id="saran" class="flex flex-col gap-4">
				{#if recordFirst}
					<a href={resolve(`/(app)/zona/[id]/catat${fromDevice}`, id)} class="btn-primary">
						{fromDevice
							? 'Catat angka dari alat'
							: latest
								? 'Catat hasil ukur'
								: 'Catat kondisi pertama'}
					</a>
					{#if !latest && !fromDevice}<p>{TOOL_NEEDS}</p>{/if}
				{:else if adviceFirst}
					<a href={plotTab('saran', plot)} class="btn-primary held:invisible">
						Lihat {advice.length} saran
					</a>
				{/if}
			</div>
			<div class="flex flex-wrap gap-2">
				{#if recordable && !recordFirst}
					<a href={resolve('/(app)/zona/[id]/catat', id)} class="btn-stack">
						<Icon name="edit" />Catat kondisi
					</a>
				{/if}
				<WhatsAppButton text={plotMessage(summary)} />
				<SpeakButton text={plotSpeech(summary)} />
			</div>
		</div>
		<nav aria-label="Tentang {plot.name}" class="max-md:order-2">
			<ul class="rows">
				{#if adviceRow}
					<li class="held:*:invisible">
						<LinkRow href={plotTab('saran', plot)} icon="advice" {...adviceRow} />
					</li>
				{/if}
				{#if latest}
					<li>
						<LinkRow
							href={plotTab('riwayat', plot)}
							icon="history"
							title="Riwayat tanah"
							note={trend ? `pH ${trend.toLowerCase()}` : 'Baru sekali diukur'}
						/>
					</li>
				{/if}
				<li>
					<LinkRow
						href={resolve('/(app)/zona/[id]/musim', id)}
						icon="harvest"
						title="Padi dan panen"
						note={stage === 'panen'
							? `Dipanen ${formatDate(plot.harvest_date!)}`
							: stage === 'lahan'
								? `Ditanam ${formatDate(data.period.start_date)}`
								: `Umur ${look.growth.days} hari, ${PHASE_NOTES[stage]}`}
					/>
				</li>
				{#if !plot.harvest_date}
					<li id="alat">
						<LinkRow
							href={gearHref}
							icon="device"
							tone={devices.length > 0 ? gear.tone : 'none'}
							title={devices.length > 0 ? 'Alat' : 'Sambungkan alat'}
							note={devices.length > 0
								? gear.text
								: 'Angka tanah terisi sendiri, tidak perlu diketik'}
						/>
					</li>
				{/if}
			</ul>
		</nav>
		<section class="flex flex-col gap-3 card max-md:order-3">
			<h2 class="text-xl font-bold">Letak petak</h2>
			<ZoneMap points={cornersOf(plot.geojson_data)} label="Peta {plot.name}" />
			{#if plot.description}
				<p class="break-words whitespace-pre-line text-muted">{plot.description}</p>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-x-4">
				<p>Luas <b>{formatArea(plot.wide_m2)}</b></p>
				<a href={resolve('/(app)/zona/[id]/ubah', id)} class="link">Ubah petak</a>
			</div>
		</section>
	</div>
</main>
