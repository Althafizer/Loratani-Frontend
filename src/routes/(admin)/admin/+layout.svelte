<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import { initialsOf, ROLES } from '#lib/user.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="flex min-h-dvh flex-col lg:flex-row">
	<aside
		class="flex flex-wrap items-center gap-x-4 gap-y-3 bg-forest px-5 py-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-[250px] lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-7 lg:px-4 lg:py-6"
	>
		<div class="flex items-center gap-2.5 lg:px-1.5">
			<Logo />
			<div class="flex flex-col">
				<span class="text-lg font-bold">Loratani</span>
				<span class="text-xs tracking-wide text-forest-soft">PANEL ADMIN</span>
			</div>
		</div>
		<!-- Lahan, node, sensor, dan rentang ideal menyusul setelah backend mendukungnya. -->
		<nav aria-label="Menu admin" class="ml-auto lg:ml-0">
			<a
				href={resolve('/(admin)/admin')}
				aria-current="true"
				class="flex h-11 items-center gap-3 rounded-xl bg-sun px-3.5 text-[15px] font-semibold text-forest"
			>
				<svg
					width="20"
					height="20"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<circle cx="9" cy="8" r="3.5" />
					<path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5" />
					<path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
					<path d="M18.5 14.8c1.9.7 3 2.3 3 5.2" />
				</svg>Akun
			</a>
		</nav>
		<div class="flex w-full items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch">
			<div class="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-forest-light p-2.5">
				<span
					class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-sun text-sm font-bold text-forest"
					aria-hidden="true"
				>
					{initialsOf(data.profile.full_name)}
				</span>
				<div class="flex min-w-0 flex-col">
					<span class="truncate text-sm font-semibold">{data.profile.full_name}</span>
					<span class="text-xs text-forest-soft">{ROLES[data.profile.role]}</span>
				</div>
			</div>
			<a
				href={resolve('/(app)')}
				class="flex min-h-11 items-center px-3 text-sm font-semibold text-white"
			>
				Aplikasi petani
			</a>
			<form method="POST" action="{resolve('/(app)/akun')}?/keluar" use:enhance>
				<button class="min-h-11 px-3 text-sm font-semibold text-sun">Keluar</button>
			</form>
		</div>
	</aside>
	<main class="flex min-w-0 flex-1 flex-col gap-[22px] px-5 py-7 lg:px-9">
		{@render children()}
	</main>
</div>
