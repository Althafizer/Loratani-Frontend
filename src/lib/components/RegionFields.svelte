<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { REGION_LEVELS, type Region, type RegionLevel, type RegionNames } from '#lib/region.ts';
	import Field from './Field.svelte';
	import SelectField from './SelectField.svelte';

	let {
		values,
		errors,
		required
	}: {
		values?: RegionNames;
		errors?: Partial<Record<RegionLevel, string>>;
		required: boolean;
	} = $props();

	const names = $state(untrack(() => REGION_LEVELS.map(({ key }) => values?.[key] ?? '')));
	/** Daftar per tingkat; `undefined` berarti belum dimuat. */
	let lists = $state.raw<(Region[] | undefined)[]>([]);
	let loading = $state<number>();
	let failed = $state(false);
	/** Jawaban untuk pilihan yang sudah diganti harus diabaikan. */
	let run = 0;

	/** Lokasi boleh kosong semua di zona lama, tetapi tidak boleh terisi sebagian. */
	const mustFill = $derived(required || names.some(Boolean));

	/** Memuat daftar sebuah tingkat, lalu tingkat di bawahnya selama namanya sudah terpilih. */
	async function load(start: number): Promise<void> {
		const current = ++run;
		failed = false;
		try {
			for (let i = start; i < REGION_LEVELS.length; i++) {
				const parent = i && lists[i - 1]?.find(({ name }) => name === names[i - 1]);
				if (parent === undefined) break;
				loading = i;
				const url = resolve('/(app)/wilayah/[tingkat]', { tingkat: REGION_LEVELS[i].key });
				const response = await fetch(parent ? `${url}?induk=${parent.code}` : url, {
					headers: { accept: 'application/json' },
					redirect: 'error'
				});
				if (!response.ok) throw new Error(`Status ${response.status}`);
				const list = (await response.json()) as Region[];
				if (current !== run) return;
				if (list.length === 0) throw new Error('Daftar kosong');
				lists = [...lists.slice(0, i), list];
			}
		} catch (err) {
			if (current !== run) return;
			console.warn('Daftar wilayah gagal dimuat', err);
			failed = true;
		}
		loading = undefined;
	}

	function choose(level: number, name: string): void {
		names[level] = name;
		names.fill('', level + 1);
		lists = lists.slice(0, level + 1);
		void load(level + 1);
	}

	function optionsOf(level: number): Record<string, string> {
		const hint =
			loading === level
				? 'Memuat…'
				: level > 0 && !names[level - 1]
					? `Pilih ${REGION_LEVELS[level - 1].label.toLowerCase()} dulu`
					: `Pilih ${REGION_LEVELS[level].label.toLowerCase()}`;
		// Nama tersimpan tetap menjadi pilihan walau daftarnya belum ada atau ejaannya berbeda.
		const all = [names[level], ...(lists[level] ?? []).map(({ name }) => name)].filter(Boolean);
		if (lists[level]) all.sort((a, b) => a.localeCompare(b, 'id'));
		return { '': hint, ...Object.fromEntries(all.map((name) => [name, name])) };
	}

	onMount(() => {
		void load(0);
		return () => run++;
	});
</script>

<fieldset class="flex flex-col gap-5 card">
	<legend class="float-left w-full text-xl font-bold">Lokasi sawah</legend>
	{#if failed}
		<div>
			<p>Daftar wilayah belum bisa dimuat. Ketik saja lokasinya.</p>
			<button type="button" class="link" onclick={() => load(0)}>Coba muat lagi</button>
		</div>
	{:else}
		<p class="-mt-3 text-muted">
			{required
				? 'Dipakai AI untuk menyesuaikan saran.'
				: 'Belum diisi. Lengkapi agar saran AI sesuai dengan lokasinya.'}
		</p>
	{/if}
	{#each REGION_LEVELS as { key, label }, i (key)}
		{#if failed}
			<Field
				{label}
				name={key}
				required={mustFill}
				maxlength={100}
				autocomplete="off"
				bind:value={names[i]}
				error={errors?.[key]}
			/>
		{:else}
			<SelectField
				{label}
				name={key}
				required={mustFill}
				options={optionsOf(i)}
				value={names[i]}
				disabled={!names[i] && !lists[i]}
				onchange={(event: Event & { currentTarget: HTMLSelectElement }) =>
					choose(i, event.currentTarget.value)}
				error={errors?.[key]}
			/>
		{/if}
	{/each}
</fieldset>
