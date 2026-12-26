<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ProfileFields from '#lib/components/ProfileFields.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const values = $derived(form?.values ?? data.profile);
</script>

<svelte:head><title>Ubah data diri · Loratani</title></svelte:head>

<div class="split">
	<PageHeader back={resolve('/(app)/akun')} backLabel="Akun" title="Ubah data diri" />

	<main class="px-5 pt-2 lg:px-0 lg:pt-7">
		<Form class="flex flex-col gap-5 card lg:p-8" done="Data diri disimpan">
			{#snippet children(sending)}
				{#if form?.problem}<Alert>{form.problem}</Alert>{/if}
				<ProfileFields {values} errors={form?.errors} />
				<Field
					label="Nomor HP"
					hint="boleh kosong"
					name="phone_number"
					type="tel"
					autocomplete="tel"
					maxlength={20}
					value={values.phone_number ?? ''}
					error={form?.errors?.phone_number}
				/>
				<button class="mt-1 btn-primary" disabled={sending}>
					{sending ? 'Menyimpan…' : 'Simpan perubahan'}
				</button>
			{/snippet}
		</Form>
	</main>
</div>
