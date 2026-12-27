<script lang="ts">
	import { SYMPTOM_COLORS } from '#lib/paddy.ts';
	import type { Symptom } from '#lib/types.ts';

	let { symptom }: { symptom: Symptom } = $props();

	const id = $props.id();
	const BLADE = 'M3 35C17 11 62-1 117 9 92 29 44 47 3 35z';
	/** Bagian daun yang berubah warna, dihitung dari ujungnya. */
	const CHANGED: Partial<Record<Symptom, string>> = {
		daun_tua_menguning: 'M34 0h90v44H28z',
		daun_jingga_kemerahan: 'M44 0h80v44H36z',
		ujung_daun_kering: 'M84 0h40v44H78l7-12-6-9z'
	};
	const SPOTS = [
		[30, 25],
		[48, 15],
		[56, 28],
		[74, 13],
		[82, 22]
	];
</script>

<!-- Sehelai daun padi dengan satu gejala. Nama gejalanya selalu ditulis di sampingnya. -->
<svg viewBox="0 0 120 44" class="block w-full" aria-hidden="true">
	<clipPath {id}><path d={BLADE} /></clipPath>
	<path d={BLADE} fill="#5f8f32" />
	<g clip-path="url(#{id})">
		{#if CHANGED[symptom]}<path d={CHANGED[symptom]} fill={SYMPTOM_COLORS[symptom]} />{/if}
		{#if symptom === 'bercak_coklat'}
			{#each SPOTS as [x, y] (x)}
				<ellipse cx={x} cy={y} rx="7" ry="4.6" fill="#d9c25a" transform="rotate(-12 {x} {y})" />
				<ellipse cx={x} cy={y} rx="4.8" ry="2.8" fill="#6e4420" transform="rotate(-12 {x} {y})" />
			{/each}
		{/if}
		<path d="M3 35C40 28 80 18 117 9" fill="none" stroke="#fff" stroke-opacity=".55" />
	</g>
</svg>
