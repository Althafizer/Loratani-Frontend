<script lang="ts">
	import { formatNumber } from '#lib/condition.ts';
	import { daysBetween, formatShort } from '#lib/date.ts';

	let {
		points,
		from,
		to,
		label,
		unit = '',
		ideal
	}: {
		/** Dari tanggal terlama, minimal satu titik. */
		points: { date: string; value: number }[];
		from: string;
		to: string;
		label: string;
		unit?: string;
		ideal?: { min: number; max: number };
	} = $props();

	const WIDTH = 314;
	const LEFT = 42;
	const RIGHT = 304;
	const TOP = 14;
	const BOTTOM = 150;

	const withUnit = (value: number) => `${formatNumber(value)}${unit && ` ${unit}`}`;

	/** Garis bantu di angka bulat yang mencakup semua nilai dan rentang ideal. */
	const ticks = $derived.by(() => {
		const values = points.map(({ value }) => value);
		if (ideal) values.push(ideal.min, ideal.max);
		const low = Math.min(...values);
		const high = Math.max(...values);
		const rough = (high - low || Math.abs(high) * 0.2 || 1) / 3;
		const power = 10 ** Math.floor(Math.log10(rough));
		const step = [1, 2, 5, 10].map((n) => n * power).find((size) => size >= rough)!;
		let first = Math.floor(low / step);
		let last = Math.ceil(high / step);
		if (first === last) last++;
		// Nilai yang sama semua ditaruh di tengah, bukan menempel di tepi.
		if (low === high && first > 0) first--;
		return Array.from({ length: last - first + 1 }, (_, i) =>
			Number(((first + i) * step).toFixed(6))
		);
	});
	const y = $derived((value: number) => {
		const low = ticks[0];
		return BOTTOM - ((value - low) / (ticks.at(-1)! - low)) * (BOTTOM - TOP);
	});
	const x = $derived(
		(date: string) =>
			LEFT + (daysBetween(from, date) / Math.max(1, daysBetween(from, to))) * (RIGHT - LEFT)
	);

	let chosen = $state<string>();
	const active = $derived(points.find(({ date }) => date === chosen) ?? points.at(-1)!);
	const last = $derived(points.at(-1)!);
	const isIdeal = (value: number) => !ideal || (value >= ideal.min && value <= ideal.max);

	function choose(event: PointerEvent & { currentTarget: SVGSVGElement }): void {
		const box = event.currentTarget.getBoundingClientRect();
		const at = ((event.clientX - box.left) / box.width) * WIDTH;
		chosen = points.reduce((a, b) =>
			Math.abs(x(b.date) - at) < Math.abs(x(a.date) - at) ? b : a
		).date;
	}
	function step(event: KeyboardEvent): void {
		const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (!move) return;
		event.preventDefault();
		chosen = points[Math.min(Math.max(points.indexOf(active) + move, 0), points.length - 1)].date;
	}
</script>

<div class="@container flex flex-col gap-2">
	<p class="text-base" aria-live="polite">
		<b class="text-2xl">{withUnit(active.value)}</b>
		<span class="ml-1 text-muted">{formatShort(active.date)}</span>
	</p>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<svg
		viewBox="0 0 {WIDTH} 184"
		role="img"
		tabindex="0"
		aria-label="Grafik {label}: {withUnit(points[0].value)} pada {formatShort(
			points[0].date
		)}, {withUnit(last.value)} pada {formatShort(
			last.date
		)}. Tombol panah kiri dan kanan memilih titik."
		class="w-full touch-pan-y text-[1.0625rem] select-none @min-[24rem]:text-[0.78rem]"
		onpointerdown={choose}
		onpointermove={choose}
		onkeydown={step}
	>
		{#if ideal}
			<rect
				x={LEFT}
				y={y(ideal.max)}
				width={RIGHT - LEFT}
				height={y(ideal.min) - y(ideal.max)}
				class="fill-good-soft"
			/>
		{/if}
		{#each ticks as tick (tick)}
			<line x1={LEFT} x2={RIGHT} y1={y(tick)} y2={y(tick)} class="stroke-divider" />
			<text x={LEFT - 6} y={y(tick) + 6} text-anchor="end" class="fill-muted">
				{formatNumber(tick)}
			</text>
		{/each}
		<line x1={x(active.date)} x2={x(active.date)} y1={TOP} y2={BOTTOM} class="stroke-line-strong" />
		{#if last.date < to}
			<line
				x1={x(last.date)}
				x2={RIGHT}
				y1={y(last.value)}
				y2={y(last.value)}
				stroke-width="2"
				stroke-dasharray="3 5"
				class="stroke-muted"
			/>
		{/if}
		<polyline
			points={points.map(({ date, value }) => `${x(date)},${y(value)}`).join(' ')}
			fill="none"
			stroke-width="2"
			stroke-linejoin="round"
			class="stroke-forest"
		/>
		{#each points as { date, value } (date)}
			<circle
				cx={x(date)}
				cy={y(value)}
				r={date === active.date ? 7 : 5}
				stroke-width="2"
				class={isIdeal(value) ? 'fill-forest stroke-white' : 'fill-white stroke-danger'}
				style:stroke-width={isIdeal(value) ? 2 : 3}
			/>
		{/each}
		<text x={LEFT} y="176" class="fill-muted">{formatShort(from)}</text>
		<text x={RIGHT} y="176" text-anchor="end" class="fill-muted">{formatShort(to)}</text>
	</svg>
	{#if ideal || last.date < to}
		<ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
			{#if ideal}
				<li class="flex items-center gap-1.5">
					<span class="h-3 w-4 rounded-sm bg-good-soft"></span>Yang baik {formatNumber(
						ideal.min
					)}–{formatNumber(ideal.max)}
				</li>
				<li class="flex items-center gap-1.5">
					<span class="size-3 rounded-full border-3 border-danger bg-white"></span>Terlalu asam atau
					basa
				</li>
			{/if}
			{#if last.date < to}
				<li class="flex items-center gap-1.5">
					<span class="w-4 border-t-2 border-dashed border-muted"></span>Belum ada data
				</li>
			{/if}
		</ul>
	{/if}
</div>
