<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div role="alert" class="flex gap-3 rounded-[14px] bg-danger-soft px-4 py-3.5 text-danger-ink">
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2.4"
		stroke-linecap="round"
		class="shrink-0 text-danger"
		aria-hidden="true"
	>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 8v5" />
		<path d="M12 16.5h.01" />
	</svg>
	<div>{@render children()}</div>
</div>
