<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import PasswordField from '#lib/components/PasswordField.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { SAWAH_3D } from '#lib/sawah3d.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const wrong = $derived(form && 'wrong' in form);
</script>

<svelte:head><title>Masuk | Loratani</title></svelte:head>

<header class="flex flex-col gap-4 px-5 pt-8 lg:pt-0">
	<Logo size={52} />
	<div class="flex flex-col gap-1">
		<h1 class="text-3xl font-bold">Tahu keadaan tanah sawah Anda.</h1>
		<p>Catat hasil ukur, lalu dapatkan saran untuk tiap petak.</p>
	</div>
</header>

<main class="px-5 py-6">
	<Form class="flex flex-col gap-5">
		{#snippet children(sending)}
			{#if wrong}
				<Alert><b>Email atau kata sandi salah.</b> Periksa lagi, lalu coba masuk.</Alert>
			{:else if form && 'problem' in form}
				<Alert>{form.problem}</Alert>
			{/if}
			<Field
				label="Email"
				name="email"
				type="email"
				autocomplete="username"
				required
				value={form?.email ?? ''}
				aria-invalid={wrong ? true : undefined}
			/>
			<PasswordField
				label="Kata sandi"
				name="password"
				autocomplete="current-password"
				required
				aria-invalid={wrong ? true : undefined}
			/>
			<button class="mt-1 btn-primary" disabled={sending}>
				{sending ? 'Memeriksa…' : 'Masuk'}
			</button>
		{/snippet}
	</Form>

	<div class="mt-6 flex flex-col gap-3 border-t border-line pt-6">
		<p>Belum punya akun?</p>
		<a href={resolve('/(auth)/daftar')} class="btn-outline">Buat akun baru</a>
		<a href={SAWAH_3D} rel="external" class="btn-outline">
			<Icon name="cube" />Lihat simulasi sawah 3D
		</a>
		<p class="text-muted">Lupa kata sandi? Hubungi tim Loratani.</p>
	</div>
</main>
