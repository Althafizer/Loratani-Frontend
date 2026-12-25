<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import {
		advisedCondition,
		ageLabel,
		formatNumber,
		freshRecommendations,
		phStatus,
		SOIL_FIELDS,
		STALE_DAYS
	} from '#lib/condition.ts';
	import { daysBetween, formatDay } from '#lib/date.ts';
	import { formatArea } from '#lib/geo.ts';
	import { Marks } from '#lib/marks.svelte.ts';
	import { seasonSummary } from '#lib/season.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const season = $derived(data.season);
	// svelte-ignore state_referenced_locally
	const marks = new Marks(data.userId);

	const zones = $derived(
		data.zones.map((zone) => {
			const latest = zone.conditions.at(0);
			const advised = advisedCondition(zone.conditions);
			return {
				...zone,
				latest,
				ph: latest && phStatus(latest.ph),
				todo:
					marks.ready && advised
						? freshRecommendations(advised).find(({ id }) => !marks.get(id))
						: undefined
			};
		})
	);
</script>

<svelte:head><title>Beranda · Loratani</title></svelte:head>

<header class="flex flex-col gap-[18px] rounded-b-[28px] bg-forest px-5 pt-5 pb-6 text-white">
	<div class="flex items-center gap-2.5">
		<Logo />
		<span class="text-xl font-bold">Loratani</span>
		<span class="ml-auto text-sm text-forest-soft">{formatDay(data.today)}</span>
	</div>
	<div class="flex flex-col gap-1.5">
		<h1 class="text-[30px] leading-tight font-bold break-words">{season?.name ?? 'Beranda'}</h1>
		<p class="text-forest-soft">
			{season ? seasonSummary(season, data.today) : 'Belum ada musim tanam'}
		</p>
	</div>
	{#if zones.length > 0}
		<div class="grid grid-cols-2 gap-2">
			{#each zones as { id, name, ph } (id)}
				<a
					href={resolve('/(app)/zona/[id]', { id })}
					class={[
						'flex min-h-[104px] min-w-0 flex-col justify-between gap-2 rounded-[14px] p-3',
						ph ? (ph.ok ? 'bg-[#2e7d32]' : 'bg-[#b3261e]') : 'bg-forest-light'
					]}
				>
					<span class="text-lg leading-tight font-bold break-words">{name}</span>
					<span class="text-sm font-semibold">
						{ph ? `pH ${ph.label.toLowerCase()}` : 'Belum ada data'}
					</span>
				</a>
			{/each}
		</div>
	{/if}
	{#if season}
		<a
			href={resolve('/(app)/musim')}
			class="flex h-11 items-center self-start rounded-xl bg-forest-light px-3.5 text-[15px] font-medium"
		>
			Semua musim tanam
		</a>
	{/if}
</header>

<main class="flex flex-col gap-4 px-5 pt-[22px] pb-6">
	{#if !season}
		<section class="flex flex-col gap-3.5 card">
			<div
				class="flex size-14 items-center justify-center rounded-2xl bg-warn-soft text-warn"
				aria-hidden="true"
			>
				<svg
					width="30"
					height="30"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M12 21v-9" />
					<path d="M12 12c0-4 3-7 8-7 0 5-3 7-8 7z" />
					<path d="M12 12C12 8 9 5 4 5c0 4 3 7 8 7" />
				</svg>
			</div>
			<h2 class="text-[22px] leading-tight font-bold">Mulai dengan tanggal tanam</h2>
			<p class="text-muted">
				Loratani perlu tahu kapan padi ditanam untuk menghitung umur tanaman dan memberi saran yang
				tepat.
			</p>
			<a href={resolve('/(app)/musim/baru')} class="btn-primary">Mulai musim tanam</a>
		</section>
	{:else}
		<h2 class="text-xl font-bold">Zona Anda</h2>
		{#each zones as zone (zone.id)}
			<article class="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_0_var(--color-line)]">
				<div
					class={[
						'flex items-center justify-between gap-3 px-[18px] py-3.5',
						zone.ph ? (zone.ph.ok ? 'bg-good-soft' : 'bg-danger-soft') : 'bg-divider'
					]}
				>
					<h3 class="min-w-0 text-[22px] leading-tight font-bold break-words">{zone.name}</h3>
					<span class="shrink-0 text-[15px] font-bold">
						{zone.harvest_date ? 'Sudah panen' : zone.ph ? '' : 'Belum ada data'}
					</span>
				</div>
				<div class="flex flex-col gap-3.5 px-[18px] pt-4 pb-[18px]">
					<p class="text-[15px] break-words text-muted">
						{zone.variety} · {formatArea(zone.wide_m2)}
					</p>
					{#if zone.latest}
						{@const latest = zone.latest}
						{@const stale =
							!zone.harvest_date && daysBetween(latest.input_date, data.today) >= STALE_DAYS}
						<dl class="grid grid-cols-3 gap-2">
							{#each SOIL_FIELDS.slice(0, 3) as { key, label, unit } (key)}
								{@const bad = key === 'ph' && !zone.ph?.ok}
								<div
									class={[
										'min-w-0 rounded-[14px] p-2.5',
										bad ? 'bg-danger-soft text-danger-ink' : 'bg-canvas'
									]}
								>
									<dt class={['text-[13px]', !bad && 'text-muted']}>{label}</dt>
									<dd class="text-xl font-bold">
										{formatNumber(latest[key])}{unit}
										{#if key === 'ph'}
											<span
												class={['block text-[13px]', zone.ph?.ok ? 'text-good' : 'text-danger']}
											>
												{zone.ph?.label}
											</span>
										{/if}
									</dd>
								</div>
							{/each}
						</dl>
						<p class="text-[15px] text-muted">
							Diukur {ageLabel(latest.input_date, data.today).toLowerCase()}
							{#if stale}· <b class="text-warn">perlu diukur</b>{/if}
						</p>
					{:else if !zone.harvest_date}
						<p class="text-muted">Belum ada pengukuran. Catat kondisi pertama di detail zona.</p>
					{/if}
					{#if zone.todo}
						<a
							href={resolve('/(app)/zona/[id]', { id: zone.id })}
							class="btn-primary h-auto min-h-14 px-4 py-2 text-center text-[17px]"
						>
							<span class="min-w-0 break-words">{zone.todo.title}</span>
						</a>
					{:else}
						<a href={resolve('/(app)/zona/[id]', { id: zone.id })} class="btn-outline">
							<span class="min-w-0 break-words">Lihat detail {zone.name}</span>
						</a>
					{/if}
				</div>
			</article>
		{:else}
			<p class="card text-muted">
				Belum ada zona di musim ini. Tandai petak sawah Anda di peta untuk mulai memantaunya.
			</p>
		{/each}
		<a
			href={resolve(`/(app)/zona/baru?musim=${season.id}`)}
			class={zones.length > 0 ? 'btn-outline' : 'btn-primary'}
		>
			Tambah zona
		</a>
	{/if}
</main>
