<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Akun baru | Admin Loratani</title></svelte:head>

<div class="-mx-5 -mt-3 lg:mx-0 lg:-mt-7">
	<PageHeader back={resolve('/(admin)/admin')} backLabel="Daftar akun" title="Buat akun petani" />
</div>

{#if form?.created}
	<section class="flex max-w-[640px] flex-col gap-4 card" role="status">
		<h2 class="text-xl font-bold">Akun sudah dibuat</h2>
		<p>
			Catat kata sandi ini sekarang. Setelah halaman ditutup, kata sandi tidak bisa dilihat lagi.
		</p>
		<dl class="flex flex-col gap-3 rounded-2xl bg-canvas p-4">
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
	<section class="max-w-[640px] card">
		<Form class="flex flex-col gap-5">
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
				<p class="rounded-2xl bg-canvas p-4">
					Kata sandi dibuat otomatis dan ditampilkan sekali setelah disimpan.
				</p>
				<button class="btn-primary" disabled={sending}>
					{sending ? 'Membuat akun…' : 'Buat akun'}
				</button>
			{/snippet}
		</Form>
	</section>
{/if}
