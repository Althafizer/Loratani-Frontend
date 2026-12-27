<script lang="ts">
	import { fade } from 'svelte/transition';
	import { toast } from '#lib/toast.svelte.ts';
	import Icon from './Icon.svelte';
</script>

<!-- Wadahnya selalu ada agar pembaca layar ikut membacakan pesan baru. Di atas menu dan peta. -->
<div
	role="status"
	class="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[1100] flex justify-center px-5"
>
	{#if toast.current}
		{#key toast.current.id}
			<p
				in:fade={{ duration: 150 }}
				class="flex max-w-[440px] items-center gap-3 rounded-2xl bg-ink px-4 py-3.5 font-semibold text-white shadow-lg"
			>
				<Icon name="check" class="size-6 text-sun" />
				{toast.current.text}
			</p>
		{/key}
	{/if}
</div>
