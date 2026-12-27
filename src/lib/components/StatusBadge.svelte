<script lang="ts">
	import type { User } from '#lib/types.ts';
	import { STATUSES } from '#lib/user.ts';
	import Badge from './Badge.svelte';

	let { status }: { status: User['status'] } = $props();
	const tones = { active: 'good', inactive: 'none', banned: 'danger' } as const;
</script>

<!-- Status akun di panel admin. Status petak memakai StatusTag. -->
<Badge tone={tones[status]}>{STATUSES[status]}</Badge>
