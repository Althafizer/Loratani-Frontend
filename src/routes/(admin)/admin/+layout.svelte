<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { ROLES } from '#lib/user.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const item =
		'flex min-h-13 items-center justify-center gap-2 rounded-2xl px-3.5 font-medium text-muted hover:bg-canvas lg:w-full lg:justify-start lg:gap-3';
</script>

<div class="shell">
	<header
		class="flex flex-col gap-3 border-b border-line bg-white px-5 py-3 lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:border-r lg:border-b-0 lg:px-4 lg:py-7 2xl:border-l"
	>
		<div class="flex items-center gap-2.5 lg:px-2">
			<Logo />
			<span class="text-sm text-muted">Panel admin</span>
		</div>
		<!-- Lahan, node, sensor, dan rentang ideal menyusul setelah backend mendukungnya. -->
		<nav aria-label="Menu admin" class="flex flex-wrap gap-2 lg:flex-1 lg:flex-col">
			<a
				href={resolve('/(admin)/admin')}
				aria-current="true"
				class={[item, 'bg-forest font-bold text-white hover:bg-forest']}
			>
				<Icon name="users" />Akun
			</a>
			<a href={resolve('/(app)/(tab)')} class={item}><Icon name="home" />Aplikasi petani</a>
			<form
				method="POST"
				action="{resolve('/(app)/akun')}?/keluar"
				use:enhance
				class="lg:mt-auto lg:border-t lg:border-line lg:pt-4"
			>
				<p class="hidden px-3.5 pb-2 text-sm leading-snug lg:block">
					<b class="block wrap-anywhere">{data.profile.full_name}</b>
					<span class="text-muted">{ROLES[data.profile.role]}</span>
				</p>
				<button class={item}><Icon name="logout" />Keluar</button>
			</form>
		</nav>
	</header>
	<main class="flex min-w-0 flex-col gap-5 px-5 py-6 lg:px-10 lg:py-8">
		{@render children()}
	</main>
</div>
