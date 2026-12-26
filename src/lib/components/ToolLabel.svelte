<script lang="ts">
	import type { Tool } from '#lib/tools.ts';

	let { tool }: { tool: Tool } = $props();
</script>

<!-- Karung perlu nama, supaya tidak dikira pupuk. Benda lain sudah jelas dari bentuknya. -->
{#if tool === 'dolomit'}
	<p class="text-right text-sm leading-tight"><b>Dolomit</b><br />(kapur pertanian)</p>
{/if}
