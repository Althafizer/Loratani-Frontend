<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div role="alert" class="flex gap-3 rounded-2xl bg-danger-soft px-4 py-3.5 text-danger-ink">
	<Icon name="warn" class="size-6 text-danger" />
	<div>{@render children()}</div>
</div>
