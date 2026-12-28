<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import InstallPrompt from '#lib/components/InstallPrompt.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { openSeason } from '#lib/links.ts';
	import { SAWAH_3D } from '#lib/sawah3d.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	/** Beranda tidak membawa musim, karena isinya selalu hari ini. */
	const query = $derived(openSeason());
	/**
	 * Yang tanpa `side` ada di bawah layar HP, paling banyak lima. Selebihnya hanya di menu samping:
	 * di HP Riwayat dan Musim dibuka dari Sawah, dan Akun dari pojok atas.
	 */
	const MENU = $derived([
		{ href: resolve('/(app)/(tab)'), label: 'Beranda', icon: 'home', at: /^\/$/ },
		{
			href: resolve(`/(app)/(tab)/sawah${query}`),
			label: 'Sawah',
			icon: 'field',
			at: /^\/(sawah|zona)/
		},
		{
			href: resolve(`/(app)/(tab)/riwayat${query}`),
			label: 'Riwayat',
			icon: 'history',
			at: /^\/riwayat/,
			side: true,
			inField: true
		},
		{
			href: resolve('/(app)/musim'),
			label: 'Musim',
			icon: 'season',
			at: /^\/musim/,
			side: true,
			inField: true
		},
		{
			href: resolve(`/(app)/(tab)/saran${query}`),
			label: 'Saran',
			icon: 'advice',
			at: /^\/saran/
		},
		{ href: resolve(`/(app)/(tab)/hujan${query}`), label: 'Hujan', icon: 'rain', at: /^\/hujan/ },
		{
			href: resolve(`/(app)/(tab)/alat${query}`),
			label: 'Alat',
			icon: 'device',
			at: /^\/(alat|zona\/[^/]+\/alat)/
		},
		{ href: resolve('/(app)/akun'), label: 'Akun', icon: 'account', at: /^\/akun/, side: true }
	] as const);
	/** Menu langsung menyala saat ditekan, tanpa menunggu datanya datang. */
	const path = $derived((navigating.to ?? page).url.pathname);
	// Dari belakang, karena alamat alat sebuah petak juga cocok dengan Sawah.
	const active = $derived(MENU.findLast(({ at }) => at.test(path)));
	/** Sawah juga menyala saat Riwayat atau Musim terbuka, karena di HP keduanya ada di dalamnya. */
	const inField = $derived(active !== undefined && 'inField' in active);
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
			'main-menu fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white px-3 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-t-0 lg:border-r lg:px-4 lg:py-7 2xl:border-l',
			recording && 'max-lg:hidden'
		]}
	>
		<div class="hidden items-center gap-2.5 px-2 pb-8 text-xl font-bold lg:flex">
			<Logo />
		</div>
		<ul
			data-sveltekit-preload-code="eager"
			class="mx-auto grid max-w-[560px] grid-cols-5 lg:grid-cols-1 lg:gap-1.5"
		>
			{#each MENU as item (item.label)}
				{@const parent = item.label === 'Sawah' && inField}
				<li class={'side' in item ? 'max-lg:hidden' : undefined}>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- sudah lewat resolve() di MENU -->
					<!-- Lima tab dibagi rata, jadi hurufnya berhenti membesar saat kotaknya sudah penuh. -->
					<a
						href={item.href}
						aria-current={item === active || parent ? 'true' : undefined}
						data-parent={parent ? '' : undefined}
						class={[
							'group flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-2xl text-[min(var(--text-sm),4vw)] font-medium text-muted aria-[current]:font-bold aria-[current]:text-forest',
							'lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-base lg:not-aria-[current]:hover:bg-canvas lg:not-data-parent:aria-[current]:bg-forest lg:not-data-parent:aria-[current]:text-white',
							'inField' in item && 'lg:ml-6'
						]}
					>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
						<span
							data-busy={(item === active || parent) && navigating.to ? '' : undefined}
							class="relative rounded-full px-4 py-0.5 group-aria-[current]:bg-forest group-aria-[current]:text-white lg:bg-transparent! lg:p-0 lg:group-data-parent:text-forest"
						>
							<Icon name={item.icon} />
						</span>
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
		<!-- Di HP tautannya ada di tab Sawah. -->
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
<!-- Selama mencatat tidak mengganggu, dan di Akun sudah ada kartunya sendiri. -->
{#if !recording && page.route.id !== '/(app)/akun'}<InstallPrompt />{/if}
