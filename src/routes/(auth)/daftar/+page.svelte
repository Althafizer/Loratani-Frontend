<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PasswordField from '#lib/components/PasswordField.svelte';
	import ProfileFields from '#lib/components/ProfileFields.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const values = $derived(form?.values);
	const errors = $derived(form && 'errors' in form ? form.errors : undefined);
</script>

<svelte:head><title>Daftar · Loratani</title></svelte:head>

<PageHeader back={resolve('/(auth)/masuk')} backLabel="Masuk" title="Buat akun" />

<main class="px-6 py-7">
	<Form class="flex flex-col gap-[18px]" done="Akun berhasil dibuat">
		{#snippet children(sending)}
			{#if form && 'problem' in form}<Alert>{form.problem}</Alert>{/if}
			<ProfileFields {values} {errors} />
			<PasswordField
				label="Kata sandi (minimal 8 karakter)"
				name="password"
				autocomplete="new-password"
				required
				minlength={8}
				error={errors?.password}
			/>
			<PasswordField
				label="Ulangi kata sandi"
				name="verify_password"
				autocomplete="new-password"
				required
				error={errors?.verify_password}
			/>
			<button class="mt-1.5 btn-primary" disabled={sending}>
				{sending ? 'Membuat akun…' : 'Daftar'}
			</button>
		{/snippet}
	</Form>
</main>
