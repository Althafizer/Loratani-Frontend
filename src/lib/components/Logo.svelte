<script lang="ts">
	let { size = 40 }: { size?: number } = $props();
</script>

<div
	class="flex shrink-0 items-center justify-center rounded-[30%] bg-sun text-forest"
	style:width="{size}px"
	style:height="{size}px"
>
	<svg
		width={size * 0.56}
		height={size * 0.56}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2.2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path d="M12 21v-9" />
		<path d="M12 12c0-4 3-7 8-7 0 5-3 7-8 7z" />
		<path d="M12 12C12 8 9 5 4 5c0 4 3 7 8 7" />
	</svg>
</div>
