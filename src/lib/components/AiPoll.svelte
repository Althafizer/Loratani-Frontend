<script lang="ts">
	import { invalidateAll } from '$app/navigation';

	let { active }: { active: boolean } = $props();

	// Memuat ulang data selama hasil AI masih ditunggu dan halaman sedang dilihat.
	$effect(() => {
		if (!active) return;
		const timer = setInterval(() => {
			if (document.visibilityState === 'visible') void invalidateAll();
		}, 4000);
		return () => clearInterval(timer);
	});
</script>
