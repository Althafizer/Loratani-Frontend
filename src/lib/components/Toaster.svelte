<script lang="ts">
	import { fade } from 'svelte/transition';
	import { toast } from '#lib/toast.svelte.ts';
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
				class="flex max-w-[440px] items-center gap-3 rounded-[14px] bg-ink px-4 py-3.5 font-semibold text-white shadow-lg"
			>
				{#if toast.current.success}
					<svg
						width="22"
						height="22"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.6"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="shrink-0 text-sun"
						aria-hidden="true"
					>
						<path d="m5 12 5 5L20 7" />
					</svg>
				{/if}
				{toast.current.text}
			</p>
		{/key}
	{/if}
</div>
