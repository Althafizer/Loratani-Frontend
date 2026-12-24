<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import SelectField from '#lib/components/SelectField.svelte';
	import { ROLES, STATUSES } from '#lib/user.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const user = $derived(data.user);
	const values = $derived(form?.values ?? user);
</script>

<svelte:head><title>{user.full_name} · Admin Loratani</title></svelte:head>

<div class="flex flex-col gap-1.5">
	<a href={resolve('/(admin)/admin')} class="flex min-h-11 items-center text-[15px] underline">
		Kembali ke daftar akun
	</a>
	<h1 class="text-[30px] leading-tight font-bold [overflow-wrap:anywhere]">{user.full_name}</h1>
</div>

<div class="flex max-w-[520px] flex-col gap-[18px]">
	{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
	{#if form?.reset}
		<p role="status" class="rounded-[14px] bg-warn-soft p-4 text-warn">
			<b>Kata sandi sudah direset.</b> Kata sandi sementaranya sama dengan email akun ini:
			<b class="break-all">{user.email}</b>
		</p>
	{/if}

	{#if !data.can.edit}
		<p class="card text-muted">Hanya admin yang bisa mengubah akun ini.</p>
	{:else}
		<section class="card">
			<Form action="?/simpan" done="Perubahan akun disimpan" class="flex flex-col gap-[18px]">
				{#snippet children(sending)}
					<Field
						label="Nama lengkap"
						name="full_name"
						autocomplete="off"
						required
						maxlength={100}
						value={values.full_name}
						error={form?.errors?.full_name}
					/>
					<Field
						label="Email"
						name="email"
						type="email"
						autocomplete="off"
						required
						maxlength={255}
						value={values.email}
						error={form?.errors?.email}
					/>
					<SelectField
						label="Peran"
						name="role"
						options={ROLES}
						value={values.role}
						disabled={!data.can.role}
						error={form?.errors?.role}
					/>
					<SelectField
						label="Status"
						name="status"
						options={STATUSES}
						value={values.status}
						disabled={!data.can.access}
						error={form?.errors?.status}
					/>
					<button class="btn-primary" disabled={sending}>
						{sending ? 'Menyimpan…' : 'Simpan perubahan'}
					</button>
				{/snippet}
			</Form>
		</section>
	{/if}

	{#if data.can.access}
		<section class="flex flex-col gap-3 card">
			<h2 class="text-xl font-bold">Reset kata sandi</h2>
			<p class="text-[15px] text-muted">Untuk petani yang lupa kata sandi.</p>
			<Form action="?/reset">
				{#snippet children(sending)}
					<ConfirmDialog
						label="Reset kata sandi"
						title="Reset kata sandi {user.full_name}?"
						confirm="Ya, reset"
						{sending}
					>
						Kata sandinya akan sama dengan emailnya, dan belum bisa diganti sendiri. Siapa pun yang
						tahu email ini bisa masuk ke akunnya.
					</ConfirmDialog>
				{/snippet}
			</Form>
		</section>
		<section class="flex flex-col gap-3 card">
			<h2 class="text-xl font-bold">Hapus akun</h2>
			<p class="text-[15px] text-muted">
				Untuk mencegah login baru tanpa menghapus data, ubah status menjadi Tidak aktif.
			</p>
			<Form action="?/hapus" done="Akun dihapus">
				{#snippet children(sending)}
					<ConfirmDialog
						label="Hapus akun"
						title="Hapus akun {user.full_name}?"
						confirm="Ya, hapus"
						{sending}
					>
						Semua musim, zona, catatan, dan rekomendasinya ikut terhapus dan tidak bisa
						dikembalikan.
					</ConfirmDialog>
				{/snippet}
			</Form>
		</section>
	{/if}
</div>
