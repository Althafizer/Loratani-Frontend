<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { ROLES } from '#lib/user.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let query = $state('');
	const found = $derived.by(() => {
		const words = query.trim().toLowerCase();
		return data.users.filter(({ full_name, email }) =>
			`${full_name} ${email}`.toLowerCase().includes(words)
		);
	});
	const joined = (iso: string | null) =>
		iso
			? new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' })
			: '-';
</script>

<svelte:head><title>Akun | Admin Loratani</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div class="flex flex-col gap-1">
		<h1 class="text-3xl font-bold lg:text-4xl">Akun</h1>
		<p class="text-muted">Petani bisa mendaftar sendiri, atau dibuatkan akun di sini.</p>
	</div>
	<a href={resolve('/(admin)/admin/akun-baru')} class="btn-primary sm:w-auto sm:px-7">
		<Icon name="add" />Buat akun petani
	</a>
</div>

<section class="overflow-hidden card p-0!">
	<div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-divider p-5">
		<input
			type="search"
			bind:value={query}
			aria-label="Cari akun"
			placeholder="Cari nama atau email"
			class="field min-w-[200px] flex-1"
		/>
		<span class="text-muted" aria-live="polite">{found.length} akun</span>
	</div>
	<!-- Di HP tiap baris tabel ditumpuk supaya tidak perlu digeser ke samping. -->
	<table class="w-full text-left max-md:block">
		<thead class="border-b border-divider text-sm text-muted max-md:hidden">
			<tr class="*:px-5 *:py-3 *:font-semibold">
				<th>Nama</th><th>Peran</th><th>Status</th><th>Terdaftar</th>
				<th><span class="sr-only">Aksi</span></th>
			</tr>
		</thead>
		<tbody class="divide-y divide-divider max-md:block">
			{#each found as user (user.id)}
				<tr
					class="max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-1 max-md:px-5 max-md:py-3 md:*:px-5 md:*:py-2.5"
				>
					<td class="max-md:w-full">
						<b class="wrap-anywhere">{user.full_name}</b>
						<span class="block text-sm wrap-anywhere text-muted">{user.email}</span>
					</td>
					<td>{ROLES[user.role]}</td>
					<td><StatusBadge status={user.status} /></td>
					<td class="whitespace-nowrap max-md:hidden">{joined(user.created_at)}</td>
					<td class="max-md:ml-auto">
						<a
							href={resolve('/(admin)/admin/akun/[id]', { id: user.id })}
							aria-label="Kelola {user.full_name}"
							class="link"
						>
							Kelola
						</a>
					</td>
				</tr>
			{:else}
				<tr><td colspan="5" class="px-5 py-6">Tidak ada akun yang cocok.</td></tr>
			{/each}
		</tbody>
	</table>
</section>
