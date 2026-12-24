<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const inAccount = $derived(page.url.pathname.startsWith('/akun'));
	const tab =
		'flex h-[52px] items-center justify-center gap-2 rounded-[14px] font-semibold text-muted aria-[current]:bg-forest aria-[current]:text-white';
</script>

<div class="mx-auto flex min-h-dvh max-w-[480px] flex-col">
	<div class="flex-1">{@render children()}</div>
	<nav
		aria-label="Menu utama"
		class="sticky bottom-0 grid grid-cols-2 gap-2.5 bg-white px-5 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-1px_0_var(--color-line)]"
	>
		<a href={resolve('/(app)')} class={tab} aria-current={inAccount ? undefined : 'true'}>
			<svg
				width="22"
				height="22"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
			</svg>Beranda
		</a>
		<a href={resolve('/(app)/akun')} class={tab} aria-current={inAccount ? 'true' : undefined}>
			<svg
				width="22"
				height="22"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
			</svg>Akun
		</a>
	</nav>
</div>
