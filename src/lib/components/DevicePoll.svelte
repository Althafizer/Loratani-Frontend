<script lang="ts">
	import { invalidate } from '$app/navigation';

	/** `now` ikut maju, supaya umur angkanya bertambah juga saat sinyal HP hilang. */
	let { active, now = $bindable() }: { active: boolean; now: number } = $props();

	const EVERY_MS = 30_000;
	const refresh = () => {
		if (document.visibilityState === 'visible') void invalidate('loratani:alat');
	};

	$effect(() => {
		if (!active) return;
		const timer = setInterval(() => {
			now += EVERY_MS;
			refresh();
		}, EVERY_MS);
		return () => clearInterval(timer);
	});
</script>

<svelte:document onvisibilitychange={() => active && refresh()} />
