<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { SAWAH_3D } from '#lib/sawah3d.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const MENU = [
		{ href: resolve('/(app)'), label: 'Beranda', icon: 'home' },
		{ href: resolve('/(app)/musim'), label: 'Musim', icon: 'season' },
		{ href: resolve('/(app)/akun'), label: 'Akun', icon: 'account' }
	] as const;
	/** Menu langsung menyala saat ditekan, tanpa menunggu datanya datang. */
	const path = $derived((navigating.to ?? page).url.pathname);
	const active = $derived(MENU.slice(1).find(({ href }) => path.startsWith(href)) ?? MENU[0]);
	/** Selama mencatat, tempat menu di HP dipakai tombol Kembali dan Lanjut. */
	const recording = $derived(
		['/(app)/zona/[id]/catat', '/(app)/zona/[id]/catatan/[catatan]/ubah'].includes(
			page.route.id ?? ''
		)
	);

	/** Halaman lama memudar ke yang baru. Browser tanpa fitur ini langsung berpindah seperti biasa. */
	onNavigate((navigation) => {
		if (
			!document.startViewTransition ||
			navigation.from?.url.pathname === navigation.to?.url.pathname ||
			matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return;
		}
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<div class="shell">
	<a
		href="#isi"
		class="fixed top-2 left-2 z-20 flex min-h-13 items-center rounded-2xl bg-forest px-5 font-semibold text-white not-focus:sr-only"
	>
		Lewati menu
	</a>
	<!-- Satu menu: di bawah layar pada HP, di sisi kiri pada laptop. -->
	<nav
		aria-label="Menu utama"
		class={[
			'main-menu fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white px-3 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:sticky lg:top-0 lg:h-dvh lg:border-t-0 lg:border-r lg:px-4 lg:py-7 2xl:border-l',
			recording && 'max-lg:hidden'
		]}
	>
		<div class="hidden items-center gap-2.5 px-2 pb-8 text-xl font-bold lg:flex">
			<Logo />
		</div>
		<ul
			data-sveltekit-preload-code="eager"
			class="mx-auto grid max-w-[480px] grid-cols-3 gap-2 lg:grid-cols-1"
		>
			{#each MENU as item (item.label)}
				<li>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- sudah lewat resolve() di MENU -->
					<a
						href={item.href}
						aria-current={item === active ? 'true' : undefined}
						class="group flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-medium text-muted aria-[current]:font-bold aria-[current]:text-forest lg:min-h-13 lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-base lg:hover:bg-canvas lg:aria-[current]:bg-forest lg:aria-[current]:text-white"
					>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
						<span
							data-busy={item === active && navigating.to ? '' : undefined}
							class="relative rounded-full px-5 py-0.5 group-aria-[current]:bg-forest group-aria-[current]:text-white lg:bg-transparent! lg:p-0"
						>
							<Icon name={item.icon} />
						</span>
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
		<!-- Di HP tautannya ada di beranda, supaya menu bawah tetap tiga pilihan. -->
		<a
			href={SAWAH_3D}
			rel="external"
			class="mt-6 hidden min-h-13 items-center gap-3 rounded-2xl border-2 border-line px-4 py-2 text-base font-medium text-forest hover:border-forest lg:flex"
		>
			<Icon name="cube" />
			<span>Sawah 3D<small class="block text-sm font-normal text-muted">Simulasi alat</small></span>
		</a>
	</nav>
	<div
		id="isi"
		tabindex="-1"
		aria-busy={navigating.to ? 'true' : undefined}
		class={[
			'mx-auto min-h-dvh w-full max-w-[480px] md:max-w-[768px] lg:max-w-none lg:px-10 lg:pb-14',
			'outline-none',
			recording ? 'flex flex-col' : 'pb-28'
		]}
	>
		{@render children()}
	</div>
</div>
