<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import {
		checkStep,
		DEVICE_STEPS,
		firstBadStep,
		LAST_STEP,
		stepOf,
		STEPS,
		type ConditionFields,
		type StepErrors
	} from '#lib/condition-steps.ts';
	import {
		ageLabel,
		expectedPhase,
		LEAF_COLORS,
		leafLabel,
		PHASE_NOTES,
		PHASES,
		phStatus,
		SOIL_FIELDS,
		SYMPTOMS,
		TOOL_NEEDS
	} from '#lib/condition.ts';
	import { addDays, formatDate, formatDay, isDate } from '#lib/date.ts';
	import { typedSoil, type Device } from '#lib/device.ts';
	import { inPlotWords } from '#lib/plot.ts';
	import type { Period, Phase, Point, Symptom } from '#lib/types.ts';
	import Alert from './Alert.svelte';
	import Form from './Form.svelte';
	import Icon from './Icon.svelte';
	import LeafFigure from './LeafFigure.svelte';
	import PhaseFigure from './PhaseFigure.svelte';
	import PointMap from './PointMap.svelte';

	let {
		title,
		values,
		errors,
		period,
		today,
		corners,
		draftKey,
		device,
		fromDevice = false,
		review = false,
		submit,
		...rest
	}: {
		title: string;
		values: ConditionFields;
		errors?: StepErrors;
		period: Period;
		today: string;
		corners: Point[];
		/** Nama simpanan isian yang belum terkirim. */
		draftKey: string;
		/** Alat di petak ini yang angkanya boleh dicatat. */
		device?: Device;
		/** Langsung memakai angka alat, tanpa ditawarkan dulu. */
		fromDevice?: boolean;
		/** Dibuka langsung di ringkasan, untuk mengubah catatan yang sudah ada. */
		review?: boolean;
		submit: string;
		done: string;
	} = $props();

	/** Isian yang sudah pasti bila angkanya dari alat: diukur sekarang, di tengah petak. */
	const known = untrack(
		() => device?.soil && { input_date: today, point: values.point, soil: typedSoil(device.soil) }
	);
	let automatic = $state(untrack(() => fromDevice && known !== undefined));
	/** Langkah yang ditanyakan. Sisanya hanya dibuka lewat "Ubah" di ringkasan. */
	const asked = $derived(automatic ? DEVICE_STEPS : STEPS.map((_, i) => i));

	const initial = untrack(() => ({ ...$state.snapshot(values), ...(automatic && known) }));
	const HOME = untrack(() => (review ? LAST_STEP : asked[0]));
	const untouched = JSON.stringify(initial);
	const storage = untrack(() => `loratani:catatan:${draftKey}`);

	let fields = $state(initial);
	let step = $state(HOME);
	/** Satu langkah dibuka dari ringkasan: Lanjut dan Kembali sama-sama pulang ke ringkasan. */
	let detour = $state(false);
	let shown = $state.raw<StepErrors>({});
	/** Tanpa JavaScript semua langkah tampil berurutan sebagai satu halaman. */
	let stepping = $state(false);
	let resumed = $state(false);
	let questions: HTMLElement;

	const limits = $derived({ start: period.start_date, today, corners });
	const expected = $derived(
		isDate(fields.input_date) ? expectedPhase(fields.input_date, period.end_date) : undefined
	);
	const yesterday = $derived(addDays(today, -1));
	/** Angka yang sudah diubah petani tidak lagi disebut dari alat. */
	const isFromDevice = $derived(
		automatic &&
			fields.input_date === today &&
			JSON.stringify(fields.soil) === JSON.stringify(known?.soil)
	);
	const problems = $derived(stepping ? shown : (errors ?? {}));
	const soilWrong = $derived(SOIL_FIELDS.some(({ key }) => problems[key]));
	/** Daun sehat paling atas supaya langsung terlihat; urutan gejala yang dikirim tidak berubah. */
	const SYMPTOM_LIST = Object.entries(SYMPTOMS).sort(
		([a], [b]) => Number(b === 'tidak_ada_gejala') - Number(a === 'tidak_ada_gejala')
	);

	/** Isian yang sudah ada sebagai kalimat; kosong berarti belum diisi. */
	const answers = $derived.by(() => {
		const { input_date, phase, leaf_color, leaf_condition, soil, point } = fields;
		const ph = soil.ph && Number(soil.ph.replace(',', '.'));
		return [
			isDate(input_date) ? `${ageLabel(input_date, today)}, ${formatDate(input_date)}` : '',
			phase && `${PHASES[phase as Phase]}, ${PHASE_NOTES[phase as Phase]}`,
			leafLabel(leaf_color),
			leaf_condition.map((symptom) => SYMPTOMS[symptom as Symptom]).join(', '),
			SOIL_FIELDS.filter(({ key }) => soil[key].trim())
				.map(({ key, label, unit }) =>
					`${label} ${soil[key]} ${key === 'ph' && ph ? `(${phStatus(ph).label.toLowerCase()})` : unit}`.trim()
				)
				.concat(
					isFromDevice ? `Dari ${device!.name}${device!.simulated ? ' (data simulasi)' : ''}` : []
				)
				.join('\n'),
			String(point) === String(values.point)
				? review
					? 'Di titik yang dicatat dulu'
					: 'Di tengah petak'
				: 'Di titik yang Anda pilih'
		];
	});

	/** "Tidak ada gejala" dan gejala lain saling meniadakan. */
	function pickSymptom(symptom: string): void {
		fields.leaf_condition = fields.leaf_condition.filter((other) =>
			symptom === 'tidak_ada_gejala' ? other === symptom : other !== 'tidak_ada_gejala'
		);
	}

	const current = () => questions.querySelector<HTMLElement>('fieldset:not([hidden])')!;

	async function open(next: number, found: StepErrors = {}): Promise<void> {
		step = next;
		resumed = false;
		if (next === LAST_STEP) detour = false;
		shown = found;
		await tick();
		const wrong = current().querySelector<HTMLElement>('[aria-invalid="true"]');
		window.scrollTo(0, 0);
		(wrong ?? current().querySelector<HTMLElement>('legend'))?.focus({ preventScroll: !wrong });
	}
	function next(): void {
		const found = checkStep(step, fields, limits);
		if (Object.keys(found).length > 0) return void open(step, found);
		const bad = firstBadStep(fields, limits);
		void open(detour ? (bad < 0 ? LAST_STEP : bad) : asked[asked.indexOf(step) + 1]);
	}
	const back = () => void open(detour ? LAST_STEP : asked[asked.indexOf(step) - 1]);
	/** Satu ketukan mengisi semua angka, lalu melompat ke yang belum dijawab. */
	function takeDevice(): void {
		automatic = true;
		detour = false;
		fields = { ...fields, ...known };
		const bad = firstBadStep(fields, limits);
		void open(bad < 0 ? LAST_STEP : bad);
	}
	function change(target: number, found?: StepErrors): void {
		detour = true;
		void open(target, found);
	}
	/** Isian yang salah dibetulkan di sini, sebelum menunggu jawaban server. */
	function beforeSubmit(event: MouseEvent): void {
		const bad = firstBadStep(fields, limits);
		if (bad < 0) return;
		event.preventDefault();
		change(bad, checkStep(bad, fields, limits));
	}
	/** Tombol Enter di papan ketik HP pindah ke isian berikutnya, lalu ke langkah berikutnya. */
	function onkeydown(event: KeyboardEvent): void {
		if (!stepping || event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
		event.preventDefault();
		const inputs = [...current().querySelectorAll<HTMLElement>('input[inputmode]')];
		const following = inputs[inputs.indexOf(event.target) + 1];
		if (inputs.includes(event.target) && following) following.focus();
		else next();
	}

	/** Browser bisa menolak penyimpanan; formulirnya tetap jalan. */
	function store(text?: string): void {
		try {
			if (text) sessionStorage.setItem(storage, text);
			else sessionStorage.removeItem(storage);
		} catch {
			// Isian hanya tidak diingat bila halaman dimuat ulang.
		}
	}
	function readDraft(): { step: number; fields: ConditionFields } | null {
		try {
			return JSON.parse(sessionStorage.getItem(storage) ?? 'null') as ReturnType<typeof readDraft>;
		} catch {
			return null;
		}
	}
	function restart(): void {
		fields = JSON.parse(untouched) as ConditionFields;
		void open(HOME);
	}

	onMount(() => {
		const draft = readDraft();
		if (draft) {
			fields = { ...fields, ...draft.fields, ...(automatic && known) };
			resumed = JSON.stringify(fields) !== untouched;
			const bad = firstBadStep(fields, limits);
			step = bad < 0 ? (automatic ? LAST_STEP : draft.step) : Math.min(draft.step, bad);
			if (automatic && bad >= 0) step = bad;
			detour = review && step !== LAST_STEP;
		}
		stepping = true;
	});
	$effect(() => {
		if (!stepping) return;
		const same = step === HOME && JSON.stringify(fields) === untouched;
		store(same ? undefined : JSON.stringify({ step, fields }));
	});
	// Jawaban server yang menolak isian membuka langkah yang salah.
	$effect(() => {
		if (errors) untrack(() => change(stepOf(errors), errors));
	});
	// Tombol kembali milik HP mundur satu langkah, bukan keluar dari formulir.
	beforeNavigate((navigation) => {
		if (navigation.type !== 'popstate' || (navigation.delta ?? 0) > 0) return;
		if (!stepping || step === HOME) return;
		navigation.cancel();
		back();
	});
</script>

{#snippet problem(name: string)}
	{#if problems[name]}
		<div id="{name}-error"><Alert>{inPlotWords(problems[name])}</Alert></div>
	{/if}
{/snippet}

{#snippet question(index: number, hint?: string)}
	<!-- `float` membuat legend ikut mengalir seperti judul biasa. -->
	<legend
		tabindex="-1"
		class="float-left w-full text-2xl leading-tight font-bold outline-none lg:text-3xl"
	>
		{#if stepping && !review && asked.includes(index)}
			<span class="sr-only">Langkah {asked.indexOf(index) + 1} dari {asked.length}.</span>
		{/if}
		{#if index < LAST_STEP || !stepping}
			{STEPS[index].title}
		{:else if review}
			Pilih yang mau diubah
		{:else}
			Periksa dulu, sudah benar?
		{/if}
	</legend>
	{#if hint}<p class="-mt-2">{hint}</p>{/if}
{/snippet}

<!-- Naik ke atas isian begitu ada angka yang kurang, karena di sanalah petani mencari jalan keluar. -->
{#snippet toolHelp()}
	{#if stepping}
		<p>
			Belum punya alat ukur pH? Minta bantuan penyuluh. Isian Anda tetap tersimpan selama halaman
			ini belum ditutup.
		</p>
	{/if}
{/snippet}

{#snippet deviceOffer()}
	{#if stepping && known && !automatic && fields.input_date === today}
		<div class="flex flex-col gap-3 rounded-3xl bg-good-soft p-4">
			<p class="leading-snug">
				<b class="block text-lg">{device!.name} sudah mengukur untuk Anda</b>
				pH {known.soil.ph}{#if known.soil.humidity}, kelembapan {known.soil
						.humidity}%{/if}{#if known.soil.temperature}, suhu {known.soil.temperature} °C{/if}{device!
					.simulated
					? ' (data simulasi)'
					: ''}
			</p>
			<button type="button" class="btn-outline" onclick={takeDevice}>
				<Icon name="device" />Pakai angka dari alat
			</button>
		</div>
	{/if}
{/snippet}

{#snippet answerList(editable: boolean)}
	<ul class="divide-y divide-divider">
		{#each answers as answer, i (i)}
			<li class="flex items-center gap-3 py-2.5">
				<span class="min-w-0 flex-1">
					<span class="block text-sm text-muted">{STEPS[i].label}</span>
					{#if answer}
						<span class="flex items-center gap-2.5 font-semibold break-words whitespace-pre-line">
							{#if i === 2}
								<span class="size-7 shrink-0 rounded-lg" style:background={fields.leaf_color}
								></span>
							{/if}
							{answer}
						</span>
					{:else}
						<span class="text-muted">Belum diisi</span>
					{/if}
				</span>
				{#if editable}
					<button type="button" class="link shrink-0 px-2" onclick={() => change(i)}>
						Ubah<span class="sr-only"> {STEPS[i].label.toLowerCase()}</span>
					</button>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<Form
	{...rest}
	novalidate={stepping}
	onsaved={() => store()}
	{onkeydown}
	class="flex flex-1 flex-col gap-4"
>
	{#snippet children(sending)}
		{#if resumed}
			<div
				role="status"
				class="flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-selected px-4 py-1.5"
			>
				<p class="py-1.5">Isian tadi belum tersimpan, jadi kami lanjutkan.</p>
				<button type="button" class="link" onclick={restart}>
					{review ? 'Batalkan ubahan' : 'Mulai dari awal'}
				</button>
			</div>
		{/if}
		<div
			class={[
				'flex flex-1 flex-col gap-5',
				step !== LAST_STEP &&
					'lg:grid lg:grid-cols-[minmax(0,44rem)_21rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-12'
			]}
		>
			<div class="flex flex-col gap-2 lg:max-w-[44rem]">
				<div class="flex flex-wrap items-baseline justify-between gap-x-4">
					<h1 class="font-semibold break-words text-muted">{title}</h1>
					{#if stepping && !review && asked.includes(step)}
						<p class="font-semibold">
							Langkah {asked.indexOf(step) + 1} dari {asked.length}
						</p>
					{/if}
				</div>
				{#if stepping && !review}
					<div class="flex gap-1.5" aria-hidden="true">
						{#each asked as i (i)}
							<span
								class={['h-2 flex-1 rounded-full', i <= step ? 'bg-forest' : 'bg-line-strong/60']}
							></span>
						{/each}
					</div>
				{/if}
				{#if isFromDevice && step === asked[0] && !detour}
					<p class="mt-1 flex items-center gap-3 rounded-2xl bg-good-soft px-4 py-3 leading-snug">
						<Icon name="check" />
						<span>
							Angka tanah sudah diambil dari {device!.name}{device!.simulated
								? ' (data simulasi)'
								: ''}. Tinggal lihat padinya.
						</span>
					</p>
				{/if}
			</div>

			<div
				bind:this={questions}
				class="flex flex-1 flex-col gap-10 lg:col-start-1 lg:max-w-[44rem] lg:flex-none"
			>
				<fieldset hidden={stepping && step !== 0} class="flex flex-col gap-4">
					{@render question(0, review || known ? undefined : TOOL_NEEDS)}
					{@render deviceOffer()}
					{@render problem('input_date')}
					{#if stepping}
						<div class="grid grid-cols-2 gap-2">
							{#each [{ word: 'Hari ini', date: today }, { word: 'Kemarin', date: yesterday }] as { word, date } (word)}
								{#if date >= period.start_date}
									<button
										type="button"
										class="toggle min-h-20 flex-col"
										aria-pressed={fields.input_date === date}
										onclick={() => (fields.input_date = date)}
									>
										<span class="text-lg font-bold">{word}</span>
										<span class="font-normal">{formatDay(date)}</span>
									</button>
								{/if}
							{/each}
						</div>
					{/if}
					<label class="flex flex-col gap-2 font-semibold">
						{stepping ? 'Atau pilih tanggal lain' : 'Tanggal ukur'}
						<input
							name="input_date"
							type="date"
							required
							min={period.start_date}
							max={today}
							bind:value={fields.input_date}
							aria-invalid={problems.input_date ? true : undefined}
							aria-describedby={problems.input_date && 'input_date-error'}
							class="field"
						/>
					</label>
				</fieldset>

				<fieldset
					hidden={stepping && step !== 1}
					class="flex flex-col gap-4"
					aria-describedby={problems.phase && 'phase-error'}
				>
					{@render question(1)}
					{@render problem('phase')}
					<div class="grid gap-2.5 sm:grid-cols-3">
						{#each Object.entries(PHASES) as [value, label] (value)}
							<label class="choice py-1.5 pl-3 sm:flex-col sm:items-stretch sm:p-4">
								<span class="w-16 shrink-0 sm:mx-auto sm:w-28">
									<PhaseFigure phase={value as Phase} />
								</span>
								<span class="flex min-w-0 flex-1 flex-col">
									<b class="text-lg leading-snug">{label}</b>
									<span class="font-normal">{PHASE_NOTES[value as Phase]}</span>
									{#if value === expected}
										<span class="text-sm font-semibold text-good">Sesuai umur padi Anda</span>
									{/if}
								</span>
								<input type="radio" name="phase" {value} required bind:group={fields.phase} />
							</label>
						{/each}
					</div>
				</fieldset>

				<fieldset
					hidden={stepping && step !== 2}
					class="flex flex-col gap-4"
					aria-describedby={problems.leaf_color && 'leaf_color-error'}
				>
					{@render question(2, 'Lihat daun teratas yang sudah terbuka penuh, di tempat teduh.')}
					{@render problem('leaf_color')}
					<!-- Selalu berjajar empat supaya bisa dibandingkan; contohnya memendek saat huruf dibesarkan. -->
					<div class="grid grid-cols-4 gap-2">
						{#each LEAF_COLORS as { scale, hex, label } (scale)}
							<label class="choice flex-col gap-1.5 px-1 pt-1 pb-2.5 text-center">
								<svg
									viewBox="0 0 60 100"
									preserveAspectRatio="none"
									class="h-[max(56px,calc(336px-14rem))] w-full rounded-xl"
									aria-hidden="true"
								>
									<rect width="60" height="100" fill={hex} />
									<path
										d="M10 0v100M20 0v100M40 0v100M50 0v100M30 0v100"
										stroke="#000"
										stroke-opacity=".12"
										vector-effect="non-scaling-stroke"
									/>
								</svg>
								<b class="text-xl leading-none">{scale}</b>
								<span class="flex-1 text-sm leading-tight">{label}</span>
								<input
									type="radio"
									name="leaf_color"
									value={hex}
									required
									bind:group={fields.leaf_color}
								/>
							</label>
						{/each}
					</div>
					<p class="text-sm text-muted">
						Angkanya sama dengan Bagan Warna Daun, kartu warna untuk mencocokkan daun.
					</p>
				</fieldset>

				<fieldset
					hidden={stepping && step !== 3}
					class="flex flex-col gap-4"
					aria-describedby={problems.leaf_condition && 'leaf_condition-error'}
				>
					{@render question(3, 'Boleh pilih lebih dari satu.')}
					{@render problem('leaf_condition')}
					<div class="grid gap-2 sm:grid-cols-2">
						{#each SYMPTOM_LIST as [value, label] (value)}
							<label class="choice">
								<input
									type="checkbox"
									name="leaf_condition"
									{value}
									bind:group={fields.leaf_condition}
									onchange={() => pickSymptom(value)}
								/>
								<!-- Kata yang disambung garis miring boleh pindah baris saat huruf dibesarkan. -->
								<span class="min-w-0 flex-1">{label.replace('/', '/\u200B')}</span>
								<span class="w-24 shrink-0"><LeafFigure symptom={value as Symptom} /></span>
							</label>
						{/each}
					</div>
				</fieldset>

				<fieldset hidden={stepping && step !== 4} class="flex flex-col gap-4">
					{@render question(4, 'Tulis angkanya seperti yang terlihat di alat.')}
					{@render deviceOffer()}
					{#if soilWrong}{@render toolHelp()}{/if}
					<div class="grid gap-x-10 gap-y-2 sm:grid-cols-2">
						{#each SOIL_FIELDS as { key, label, unit, optional } (key)}
							{#if key === 'humidity'}
								<div class="mt-3 border-t border-divider pt-4 sm:col-span-2">
									<h3 class="font-semibold">Boleh dikosongkan</h3>
									<p class="text-muted">Isi hanya angka yang ditunjukkan alat Anda.</p>
								</div>
							{/if}
							<div class="flex flex-col gap-1.5">
								<label class="flex items-center justify-between gap-3">
									<span class="min-w-0 leading-tight break-words">
										<b class="block font-semibold">{label}</b>
										<span class="text-sm text-muted">{unit || 'keasaman tanah'}</span>
									</span>
									<input
										name={key}
										inputmode="decimal"
										enterkeyhint="next"
										autocomplete="off"
										required={!optional}
										bind:value={fields.soil[key]}
										oninput={() => (shown = { ...shown, [key]: undefined })}
										aria-invalid={problems[key] ? true : undefined}
										aria-describedby={problems[key] && `${key}-error`}
										class="field w-36 shrink-0 text-xl font-semibold"
									/>
								</label>
								{@render problem(key)}
							</div>
						{/each}
					</div>
					{#if !soilWrong}{@render toolHelp()}{/if}
					<p class="text-sm text-muted">
						Nitrogen, fosfor, dan kalium dari alat hanya perkiraan. Jangan dipakai menentukan
						takaran pupuk.
					</p>
				</fieldset>

				<fieldset
					hidden={stepping && step !== 5}
					class="flex flex-col gap-4"
					aria-describedby={problems.point && 'point-error'}
				>
					{@render question(
						5,
						stepping
							? 'Titik kuning menandai tempatnya. Bila mengukur di tempat lain, ketuk tempat itu di peta.'
							: 'Dicatat di tengah petak.'
					)}
					{@render problem('point')}
					{#if stepping && step === 5}<PointMap {corners} bind:point={fields.point} />{/if}
					<input type="hidden" name="point" value={JSON.stringify(fields.point)} />
				</fieldset>

				<fieldset hidden={stepping && step !== LAST_STEP} class="flex flex-col gap-4">
					{@render question(LAST_STEP)}
					{#if stepping}
						<div class="card py-2!">{@render answerList(true)}</div>
					{/if}
					{@render problem('notes')}
					<label class="flex flex-col gap-2">
						<span>
							<b class="font-semibold">Ada hal lain yang Anda lihat?</b>
							<span class="text-muted">(boleh kosong)</span>
						</span>
						<textarea
							name="notes"
							rows="3"
							maxlength="1000"
							placeholder="Contoh: air di petak sebelah timur surut"
							class="w-full rounded-2xl border-2 border-control bg-white px-4 py-3"
							bind:value={fields.notes}></textarea>
					</label>
					{#if stepping && isFromDevice}
						<input type="hidden" name="device_node_id" value={device!.id} />
						<p>Sesudah ini angka tanah petak ini diperbarui sendiri dari alat.</p>
					{/if}
					<p>Sesudah disimpan, AI menyusun saran dari catatan ini.</p>
				</fieldset>
			</div>

			{#if stepping && step !== LAST_STEP}
				<aside
					class="hidden card lg:sticky lg:top-7 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:block lg:self-start"
				>
					<h2 class="text-xl font-bold">Isian Anda</h2>
					{@render answerList(false)}
				</aside>
			{/if}

			<!-- Di HP tombolnya menetap di bawah layar, menggantikan menu selama mengisi. -->
			<div
				class={[
					'-mx-5 mt-auto flex gap-3 border-t border-line bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:col-start-1 lg:mx-0 lg:mt-3 lg:w-full lg:max-w-[44rem] lg:self-start lg:border-0 lg:bg-transparent lg:p-0',
					stepping && 'sticky bottom-0 z-10'
				]}
			>
				{#if stepping && step !== HOME}
					<button type="button" class="btn-outline flex-1 px-2.5" disabled={sending} onclick={back}>
						<Icon name="back" />Kembali
					</button>
				{/if}
				{#if stepping && step !== LAST_STEP}
					<button type="button" class="btn-primary flex-[1.6]" onclick={next}>Lanjut</button>
				{:else}
					<button class="btn-primary flex-[1.6] px-2.5" disabled={sending} onclick={beforeSubmit}>
						{sending ? 'Menyimpan…' : submit}
					</button>
				{/if}
			</div>
		</div>
	{/snippet}
</Form>
