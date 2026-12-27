<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		DesaGandaError,
		judulHujan,
		kunciDesa,
		lokasiLengkap,
		LokasiError,
		lupakanPrakiraan,
		prakiraanZona,
		rincianHujan,
		ringkasHujan,
		saranUrea,
		UMUR_LAMA_JAM,
		waktuDibuat,
		type Hari,
		type HujanDesa
	} from '#lib/cuaca.ts';
	import type { Zone } from '#lib/types.ts';
	import IkonHujan from './IkonHujan.svelte';

	/** Zona yang sedesa digabung, jadi beranda cukup mengirim semua zonanya. */
	let {
		zones,
		onprakiraan
	}: {
		zones: Zone[];
		/** Prakiraan tiap desa yang tampil, untuk kepala beranda, bacaan, dan pesan WhatsApp. */
		onprakiraan?: (daftar: HujanDesa[]) => void;
	} = $props();

	const NAMA_HARI = ['Hari ini', 'Besok', 'Lusa'] as const;
	const JAM_MS = 3_600_000;
	/** Sampai sebanyak ini semua desa langsung tampil, supaya hujan lebat di desa kedua tidak luput. */
	const DESA_LANGSUNG = 3;

	/** Nol di server dan sebelum halaman hidup: BMKG hanya dipanggil dari browser. */
	let kini = $state(0);
	/** Bila desanya banyak, selain yang pertama baru diminta ke BMKG setelah tombolnya ditekan. */
	let semua = $state(false);

	const tanpaLokasi = $derived(zones.filter((zone) => !lokasiLengkap(zone)));
	const desa = $derived.by(() => {
		const hasil: Record<string, Zone[]> = {};
		for (const zone of zones) if (lokasiLengkap(zone)) (hasil[kunciDesa(zone)] ??= []).push(zone);
		return Object.entries(hasil);
	});
	const daftarNama = new Intl.ListFormat('id');
	const banyak = $derived(desa.length > DESA_LANGSUNG);

	const tampil = $derived(banyak && !semua ? desa.slice(0, 1) : desa);

	$effect(() => {
		if (!kini || !onprakiraan) return;
		const saat = kini;
		let usang = false;
		const janji = tampil.map(async ([, [zone]]) => ({
			desa: zone.desa,
			hari: ringkasHujan(await prakiraanZona(zone, saat), saat)
		}));
		// Desa yang gagal dilewati; kartunya sudah menjelaskan kegagalannya.
		void Promise.allSettled(janji).then((hasil) => {
			if (!usang) onprakiraan(hasil.flatMap((h) => (h.status === 'fulfilled' ? [h.value] : [])));
		});
		return () => {
			usang = true;
		};
	});

	const segarkan = () => document.hidden || (kini = Date.now());

	function cobaLagi(zone: Zone): void {
		lupakanPrakiraan(zone);
		segarkan();
	}

	// Layar yang menyala melewati tengah malam tidak boleh tetap menyebut kemarin "hari ini". Hari dan
	// contoh cuaca hanya berganti pada jam bulat, jadi cukup sekali tiap jam.
	onMount(() => {
		let pewaktu: ReturnType<typeof setTimeout>;
		const tiapJam = () => {
			segarkan();
			pewaktu = setTimeout(tiapJam, JAM_MS - (Date.now() % JAM_MS));
		};
		tiapJam();
		return () => clearTimeout(pewaktu);
	});
</script>

<svelte:document onvisibilitychange={segarkan} />

{#snippet kotak(hari: Pick<Hari, 'nama'> & Partial<Hari>)}
	<li
		class={[
			'flex min-h-[92px] items-center gap-3 rounded-2xl px-3 py-2.5 leading-snug @lg:flex-col @lg:items-start @lg:gap-2 @lg:p-4',
			hari.bagian ? 'bg-[#e1edf6]' : 'bg-canvas'
		]}
	>
		<div
			class="flex w-16 shrink-0 flex-col items-center text-center text-sm @lg:w-auto @lg:items-start @lg:text-left"
		>
			<IkonHujan jenis={hari.jenis ?? 'kosong'} />
			{hari.nama}
		</div>
		<div class="min-w-0">
			<p class="text-lg leading-snug font-bold wrap-anywhere">{hari.kata ?? '…'}</p>
			{#if hari.bagian}
				<p class="text-sm">{hari.bagian}</p>
			{:else if hari.mulai}
				<p class="text-sm">{hari.mulai}</p>
			{/if}
		</div>
	</li>
{/snippet}

{#snippet tigaHari(daftar: (Pick<Hari, 'nama'> & Partial<Hari>)[])}
	<ol class="grid gap-2 @lg:grid-cols-3">
		{#each daftar as hari (hari.nama)}{@render kotak(hari)}{/each}
	</ol>
{/snippet}

{#snippet ubahLokasi({ id, name, desa }: Zone, kelas = 'btn-outline')}
	<a href={resolve('/(app)/zona/[id]/ubah', { id })} class={kelas}>
		<span class="min-w-0 break-words">{desa ? 'Ubah' : 'Lengkapi'} lokasi {name}</span>
	</a>
{/snippet}

<!-- Kotaknya tetap ada, supaya isi di bawahnya tidak bergeser saat gagal setelah lama memuat. -->
{#snippet tanpaPrakiraan(judul: string, saran: string, tombol?: Snippet)}
	<p class="text-xl leading-tight font-bold wrap-anywhere">{judul}</p>
	{@render tombol?.()}
	{@render tigaHari(NAMA_HARI.map((nama) => ({ nama, kata: 'Belum ada data' })))}
	<p class="text-base">{saran}</p>
{/snippet}

{#snippet gagal(zone: Zone)}
	{#snippet tombol()}
		<button type="button" class="btn-outline" onclick={() => cobaLagi(zone)}>Coba lagi</button>
	{/snippet}
	{@render tanpaPrakiraan(
		'Prakiraan hujan belum bisa dimuat',
		'Mungkin sinyalnya lemah. Tunggu sebentar, lalu coba lagi.',
		tombol
	)}
{/snippet}

<section class="@container flex flex-col gap-4 card" aria-labelledby="judul-hujan">
	<h2 id="judul-hujan" class="scroll-mt-6 text-xl font-bold">Prakiraan hujan</h2>

	<!-- Tanpa ini halaman menulis "Memuat" selamanya bila JavaScript mati. -->
	<noscript>
		<p>Prakiraan hujan tidak bisa tampil karena JavaScript di browser ini mati.</p>
		<a href="https://www.bmkg.go.id" class="link">Lihat di situs BMKG</a>
	</noscript>

	{#each tampil as [kunci, petak], i (kunci)}
		<div
			class="flex flex-col gap-3 not-first-of-type:border-t not-first-of-type:border-line not-first-of-type:pt-4 noscript:hidden"
		>
			<div class="wrap-anywhere">
				{#if desa.length > 1}
					<h3 class="text-lg font-bold">{daftarNama.format(petak.map(({ name }) => name))}</h3>
				{/if}
				<p class="text-sm text-muted">{petak[0].desa}, Kecamatan {petak[0].kecamatan}</p>
			</div>
			<div class="flex flex-col gap-3" aria-live="polite">
				{#if !kini}
					{@render memuat()}
				{:else}
					{#await prakiraanZona(petak[0], kini)}
						{@render memuat()}
					{:then prakiraan}
						{@const hari = ringkasHujan(prakiraan, kini)}
						{@const judul = judulHujan(hari)}
						{@const rincian = rincianHujan(hari)}
						{@const saran = saranUrea(hari)}
						{@const umur = Math.floor((kini - prakiraan.dibuat) / JAM_MS)}
						{#if judul}
							<p class="text-xl leading-tight font-bold wrap-anywhere">{judul}</p>
							{#if rincian}<p class="leading-snug wrap-anywhere">{rincian}</p>{/if}
							{#if saran}
								<p class="rounded-xl bg-warn-soft px-3 py-2 leading-snug text-ink">{saran}</p>
							{/if}
							{@render tigaHari(hari)}
							<div class="text-sm text-muted">
								<p>Perkiraan, bisa meleset. Dibuat {waktuDibuat(prakiraan)}.</p>
								{#if umur >= UMUR_LAMA_JAM}
									<p class="font-bold text-warn">
										Prakiraan ini sudah {umur} jam, mungkin sudah berubah.
									</p>
								{/if}
								<a
									href="https://www.bmkg.go.id/cuaca/prakiraan-cuaca/{prakiraan.adm4}"
									target="_blank"
									rel="noreferrer"
									class="link"
								>
									Sumber: BMKG
								</a>
							</div>
						{:else}
							{@render gagal(petak[0])}
						{/if}
					{:catch err}
						{#if err instanceof DesaGandaError}
							{@render tanpaPrakiraan(
								'Prakiraan untuk desa ini belum bisa ditampilkan',
								`Ada dua desa bernama ${petak[0].desa} di Kecamatan ${petak[0].kecamatan}, jadi kami tidak tahu mana yang benar. Lokasi yang Anda isi tidak salah.`
							)}
						{:else if err instanceof LokasiError}
							{#snippet tombol()}{@render ubahLokasi(petak[0])}{/snippet}
							{@render tanpaPrakiraan(
								'Lokasi petak ini tidak ditemukan',
								'Periksa lagi provinsi, kabupaten, kecamatan, dan desanya.',
								tombol
							)}
						{:else}
							{@render gagal(petak[0])}
						{/if}
					{/await}
				{/if}
			</div>
		</div>
		<!-- Tombolnya tetap di tempat sesudah ditekan, jadi fokus tidak hilang dan bisa ditutup lagi. -->
		{#if banyak && i === 0}
			<button
				type="button"
				class="btn-outline noscript:hidden"
				aria-expanded={semua}
				onclick={() => (semua = !semua)}
			>
				{semua ? 'Tutup' : 'Lihat hujan di'}
				{desa.length - 1} desa lain
			</button>
		{/if}
	{/each}

	{#if desa.length === 0}
		<p class="text-base">
			Prakiraan hujan butuh nama desa. Isi dulu provinsi, kabupaten, kecamatan, dan desanya.
		</p>
	{/if}
	{#each tanpaLokasi as zone (zone.id)}
		{@render ubahLokasi(zone, desa.length ? 'link -mt-2 self-start' : undefined)}
	{/each}
</section>

{#snippet memuat()}
	<!-- Setinggi prakiraan yang umum, supaya halaman tidak banyak bergeser saat datanya tiba. -->
	<div class="flex min-h-[470px] flex-col gap-3 @lg:min-h-[300px]">
		<p class="min-h-20 text-xl leading-tight font-bold @lg:min-h-14">Memuat prakiraan hujan…</p>
		{@render tigaHari(NAMA_HARI.map((nama) => ({ nama })))}
	</div>
{/snippet}
