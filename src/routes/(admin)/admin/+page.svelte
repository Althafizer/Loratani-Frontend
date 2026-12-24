<script lang="ts">
	import { resolve } from '$app/paths';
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
	const head = 'px-4 py-3 text-xs font-semibold tracking-wide text-muted';
</script>

<svelte:head><title>Akun · Admin Loratani</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div class="flex flex-col gap-1.5">
		<h1 class="text-[30px] leading-tight font-bold">Akun</h1>
		<p class="text-[15px] text-muted">
			Petani bisa mendaftar sendiri, atau dibuatkan akun di sini.
		</p>
	</div>
	<a
		href={resolve('/(admin)/admin/akun-baru')}
		class="flex h-[46px] items-center rounded-xl bg-sun px-[18px] text-[15px] font-bold text-forest"
	>
		Akun baru
	</a>
</div>

<section class="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_0_var(--color-line)]">
	<div class="flex flex-wrap items-center gap-3 border-b border-divider px-5 py-4">
		<input
			type="search"
			bind:value={query}
			aria-label="Cari akun"
			placeholder="Cari nama atau email"
			class="field h-12 min-w-[200px] flex-1 text-[15px]"
		/>
		<span class="text-sm text-muted" aria-live="polite">{found.length} akun</span>
	</div>
	<!-- Di HP tiap baris tabel ditumpuk supaya tidak perlu digeser ke samping. -->
	<table class="w-full text-left text-[15px] max-md:block">
		<thead class="border-b border-divider max-md:hidden">
			<tr>
				<th class={head}>NAMA</th><th class={head}>PERAN</th><th class={head}>STATUS</th>
				<th class={head}>TERDAFTAR</th><th class={head}><span class="sr-only">Aksi</span></th>
			</tr>
		</thead>
		<tbody class="divide-y divide-divider max-md:block">
			{#each found as user (user.id)}
				<tr
					class="max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:px-5 max-md:py-3 md:*:px-4 md:*:py-3.5"
				>
					<td class="max-md:w-full">
						<b class="[overflow-wrap:anywhere]">{user.full_name}</b>
						<span class="block text-[13px] [overflow-wrap:anywhere] text-muted">{user.email}</span>
					</td>
					<td>{ROLES[user.role]}</td>
					<td><StatusBadge status={user.status} /></td>
					<td class="whitespace-nowrap max-md:hidden">{joined(user.created_at)}</td>
					<td class="max-md:ml-auto">
						<a
							href={resolve('/(admin)/admin/akun/[id]', { id: user.id })}
							aria-label="Kelola {user.full_name}"
							class="flex min-h-11 items-center font-semibold underline"
						>
							Kelola
						</a>
					</td>
				</tr>
			{:else}
				<tr><td colspan="5" class="px-5 py-6 text-muted">Tidak ada akun yang cocok.</td></tr>
			{/each}
		</tbody>
	</table>
</section>
