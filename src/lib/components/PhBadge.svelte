<script lang="ts">
	import { phStatus } from '#lib/condition.ts';

	let { ph }: { ph: number } = $props();
	const status = $derived(phStatus(ph));
</script>

<span
	class={[
		'shrink-0 rounded-xl px-3 py-2 text-[15px] font-bold',
		status.ok ? 'bg-good-soft text-good' : 'bg-danger-soft text-danger'
	]}
>
	{status.label}
</span>
