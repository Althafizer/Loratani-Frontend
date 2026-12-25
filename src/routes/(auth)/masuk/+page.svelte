<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import PasswordField from '#lib/components/PasswordField.svelte';
	import { toast } from '#lib/toast.svelte.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const wrong = $derived(form && 'wrong' in form);
</script>

<svelte:head><title>Masuk · Loratani</title></svelte:head>

<header class="flex flex-col gap-[18px] rounded-b-[32px] bg-forest px-6 pt-14 pb-9 text-white">
	<Logo size={64} />
	<div class="flex flex-col gap-2">
		<h1 class="text-[34px] leading-tight font-bold">Loratani</h1>
		<p class="text-[17px] text-forest-soft">
			Pantau tanah sawah dan dapatkan saran tindakan per zona.
		</p>
	</div>
</header>

<main class="px-6 py-7">
	<Form class="flex flex-col gap-[18px]">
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
			<button class="mt-1.5 btn-primary" disabled={sending}>
				{sending ? 'Memeriksa…' : 'Masuk'}
			</button>
		{/snippet}
	</Form>

	<p class="mt-6 text-center text-[15px] text-muted">
		Belum punya akun? <a href={resolve('/(auth)/daftar')} class="font-bold text-forest underline">
			Daftar
		</a><br />
		Lupa kata sandi?
		<button type="button" class="font-bold text-forest underline" onclick={toast.comingSoon}>
			Hubungi tim Loratani
		</button>
	</p>
</main>
