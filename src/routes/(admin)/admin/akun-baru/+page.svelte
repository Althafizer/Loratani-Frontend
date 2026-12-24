<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Akun baru · Admin Loratani</title></svelte:head>

<div class="flex flex-col gap-1.5">
	<a href={resolve('/(admin)/admin')} class="flex min-h-11 items-center text-[15px] underline">
		Kembali ke daftar akun
	</a>
	<h1 class="text-[30px] leading-tight font-bold">Akun petani baru</h1>
</div>

{#if form?.created}
	<section class="flex max-w-[520px] flex-col gap-4 card" role="status">
		<h2 class="text-xl font-bold">Akun sudah dibuat</h2>
		<p class="text-muted">
			Catat kata sandi ini sekarang. Setelah halaman ditutup, kata sandi tidak bisa dilihat lagi.
		</p>
		<dl class="flex flex-col gap-3 rounded-[14px] bg-canvas p-4">
			<div>
				<dt class="text-sm text-muted">Nama</dt>
				<dd class="break-words">{form.created.name}</dd>
			</div>
			<div>
				<dt class="text-sm text-muted">Email</dt>
				<dd class="break-all">{form.created.email}</dd>
			</div>
			<div>
				<dt class="text-sm text-muted">Kata sandi</dt>
				<dd class="font-mono text-xl font-bold break-all select-all">{form.created.password}</dd>
			</div>
		</dl>
		<a href={resolve('/(admin)/admin')} class="btn-primary">Selesai</a>
	</section>
{:else}
	<section class="max-w-[520px] card">
		<Form class="flex flex-col gap-[18px]">
			{#snippet children(sending)}
				{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
				<Field
					label="Nama lengkap"
					name="full_name"
					autocomplete="off"
					required
					maxlength={100}
					value={form?.values?.full_name ?? ''}
					error={form?.errors?.full_name}
				/>
				<Field
					label="Email"
					name="email"
					type="email"
					autocomplete="off"
					required
					maxlength={255}
					value={form?.values?.email ?? ''}
					error={form?.errors?.email}
				/>
				<Field
					label="Tanggal lahir"
					name="birthday"
					type="date"
					required
					min="1900-01-01"
					value={form?.values?.birthday ?? ''}
					error={form?.errors?.birthday}
				/>
				<p class="rounded-[14px] bg-canvas p-3.5 text-sm text-muted">
					Kata sandi dibuat otomatis dan ditampilkan sekali setelah disimpan.
				</p>
				<button class="btn-primary" disabled={sending}>
					{sending ? 'Membuat akun…' : 'Buat akun'}
				</button>
			{/snippet}
		</Form>
	</section>
{/if}
