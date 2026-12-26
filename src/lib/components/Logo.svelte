<script lang="ts">
	import ikon from '#lib/assets/loratani-ikon.svg';
	import tulisan from '#lib/assets/loratani-tulisan.webp';

	/** Logo resmi (Capstone/Assets, versi 2). Ukurannya rem supaya ikut pilihan Ukuran huruf. */
	let { size = 40 }: { size?: number } = $props();
</script>

<span class="inline-flex shrink-0 items-center gap-2.5">
	<img src={ikon} alt="Loratani" style:width="{size / 16}rem" style:height="{size / 16}rem" />
	<img
		src={tulisan}
		alt=""
		class="@max-[18.5rem]:hidden"
		style:width="{(size * 0.5 * 442) / 98 / 16}rem"
		style:height="{(size * 0.5) / 16}rem"
	/>
</span>
