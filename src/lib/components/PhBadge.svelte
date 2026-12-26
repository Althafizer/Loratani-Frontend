<script lang="ts">
	import { phStatus } from '#lib/condition.ts';
	import Badge from './Badge.svelte';

	let { ph }: { ph: number } = $props();
	const status = $derived(phStatus(ph));
</script>

<Badge tone={status.ok ? 'good' : 'danger'}>{status.label}</Badge>
