<script lang="ts">
	import type { User } from '#lib/types.ts';
	import { STATUSES } from '#lib/user.ts';

	let { status }: { status: User['status'] } = $props();
	const colors = {
		active: 'bg-good-soft text-good',
		inactive: 'bg-divider text-muted',
		banned: 'bg-danger-soft text-danger'
	};
</script>

<span
	class={[
		'inline-block rounded-lg px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap',
		colors[status]
	]}
>
	{STATUSES[status]}
</span>
