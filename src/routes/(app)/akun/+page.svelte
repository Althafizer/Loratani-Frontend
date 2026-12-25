<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { toast } from '#lib/toast.svelte.ts';
	import { initialsOf, ROLES } from '#lib/user.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const initials = $derived(initialsOf(data.profile.full_name));
</script>

<svelte:head><title>Akun · Loratani</title></svelte:head>

<header class="flex items-center gap-4 rounded-b-[28px] bg-forest px-5 pt-7 pb-[26px] text-white">
	<div
		class="flex size-16 shrink-0 items-center justify-center rounded-[20px] bg-sun text-2xl font-bold text-forest"
		aria-hidden="true"
	>
		{initials}
	</div>
	<div class="flex min-w-0 flex-col gap-1">
		<h1 class="text-2xl font-bold break-words">{data.profile.full_name}</h1>
		<p class="text-[15px] break-words text-forest-soft">
			{data.profile.email} · {ROLES[data.profile.role]}
		</p>
	</div>
</header>

<main class="flex flex-col gap-4 p-5">
	<ul class="rounded-[20px] bg-white px-[18px] py-1 shadow-[0_1px_0_var(--color-line)]">
		{#snippet row(title: string, detail: string)}
			<span class="font-semibold">{title}</span>
			<span class="text-sm text-muted">{detail}</span>
		{/snippet}
		<li class="border-b border-divider">
			<a
				href={resolve('/(app)/akun/ubah')}
				class="flex min-h-16 flex-col justify-center py-2 text-ink no-underline"
			>
				{@render row('Ubah profil', 'Nama, email, nomor HP, dan alamat')}
			</a>
		</li>
		{#each ['Ubah kata sandi', 'Bantuan'] as title (title)}
			<li class="border-b border-divider">
				<button
					type="button"
					class="flex min-h-16 w-full flex-col justify-center py-2 text-left"
					onclick={toast.comingSoon}
				>
					{@render row(title, 'Hubungi tim Loratani')}
				</button>
			</li>
		{/each}
		<li class="flex min-h-16 flex-col justify-center py-2">
			{@render row('Bahasa', 'Bahasa Indonesia')}
		</li>
	</ul>
	{#if data.profile.role !== 'user'}
		<a href={resolve('/(admin)/admin')} class="btn-outline">Buka panel admin</a>
	{/if}
	<form method="POST" action="?/keluar" use:enhance>
		<button class="btn-danger"> Keluar </button>
	</form>
	<p class="text-center text-[13px] text-muted">Loratani · prototipe Kelompok 3</p>
</main>
