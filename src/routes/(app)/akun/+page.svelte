<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import InstallCard from '#lib/components/InstallCard.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TextSize from '#lib/components/TextSize.svelte';
	import { initialsOf, ROLES } from '#lib/user.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Akun | Loratani</title></svelte:head>

<PageHeader back={resolve('/(app)/(tab)')} backLabel="Beranda" title="Akun" tab />

<main
	class="flex flex-col gap-5 px-5 pt-4 md:grid md:grid-cols-2 md:items-start lg:gap-7 lg:px-0 lg:pt-6"
>
	<section class="flex flex-col gap-4 card">
		<div class="flex items-center gap-4">
			<span
				class="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-forest text-2xl font-bold text-white"
				aria-hidden="true"
			>
				{initialsOf(data.profile.full_name)}
			</span>
			<div class="min-w-0">
				<h2 class="text-xl font-bold break-words">{data.profile.full_name}</h2>
				<p class="text-sm wrap-anywhere text-muted">{data.profile.email}</p>
				{#if data.profile.role !== 'user'}
					<p class="text-sm text-muted">{ROLES[data.profile.role]}</p>
				{/if}
			</div>
		</div>
		<a href={resolve('/(app)/akun/ubah')} class="btn-outline">
			<Icon name="edit" />Ubah data diri
		</a>
		{#if data.profile.role !== 'user'}
			<a href={resolve('/(admin)/admin')} class="btn-outline">
				<Icon name="users" />Buka panel admin
			</a>
		{/if}
	</section>

	<section id="huruf" class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">Ukuran huruf</h2>
		<p>Pilih yang paling enak dibaca. HP ini akan mengingatnya.</p>
		<TextSize />
	</section>

	<InstallCard />

	<section class="flex flex-col gap-3 card">
		<h2 class="text-xl font-bold">Bantuan</h2>
		<p>Lupa atau ingin mengganti kata sandi? Hubungi tim Loratani.</p>
		<form method="POST" action="?/keluar" use:enhance>
			<button class="mt-1 btn-danger"><Icon name="logout" />Keluar dari akun</button>
		</form>
	</section>

	<p class="text-center text-sm text-muted md:col-span-2 lg:text-left">
		Loratani, prototipe Kelompok 3
	</p>
</main>
