<script lang="ts">
	import { resolve } from '$app/paths';
	import Alert from '#lib/components/Alert.svelte';
	import Field from '#lib/components/Field.svelte';
	import Form from '#lib/components/Form.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PasswordField from '#lib/components/PasswordField.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const values = $derived(form?.values);
	const errors = $derived(form && 'errors' in form ? form.errors : undefined);
	const genders = [
		['male', 'Laki-laki'],
		['female', 'Perempuan'],
		['prefer_not_to_say', 'Tidak ingin menyebutkan']
	];
</script>

<svelte:head><title>Daftar · Loratani</title></svelte:head>

<PageHeader back={resolve('/(auth)/masuk')} backLabel="Masuk" title="Buat akun" />

<main class="px-6 py-7">
	<Form class="flex flex-col gap-[18px]" done="Akun berhasil dibuat">
		{#snippet children(sending)}
			{#if form && 'problem' in form}<Alert>{form.problem}</Alert>{/if}
			<Field
				label="Nama lengkap"
				name="full_name"
				autocomplete="name"
				required
				maxlength={100}
				value={values?.full_name ?? ''}
				error={errors?.full_name}
			/>
			<Field
				label="Email"
				name="email"
				type="email"
				autocomplete="username"
				required
				maxlength={255}
				value={values?.email ?? ''}
				error={errors?.email}
			/>
			<fieldset class="flex flex-col gap-2.5" aria-describedby={errors?.gender && 'gender-error'}>
				<legend class="mb-2 font-semibold">Jenis kelamin</legend>
				{#each genders as [value, label] (value)}
					<label
						class="flex min-h-14 items-center gap-3 rounded-[14px] border-2 border-line bg-white px-4 has-checked:border-forest has-checked:bg-selected has-checked:font-semibold"
					>
						<input
							type="radio"
							name="gender"
							{value}
							required
							checked={values?.gender === value}
							class="size-[22px] accent-forest"
						/>{label}
					</label>
				{/each}
				{#if errors?.gender}<p id="gender-error" class="text-sm text-danger">
						{errors.gender}
					</p>{/if}
			</fieldset>
			<Field
				label="Tanggal lahir"
				name="birthday"
				type="date"
				autocomplete="bday"
				required
				min="1900-01-01"
				value={values?.birthday ?? ''}
				error={errors?.birthday}
			/>
			<Field
				label="Alamat"
				hint="boleh kosong"
				name="address"
				autocomplete="street-address"
				maxlength={255}
				value={values?.address ?? ''}
				error={errors?.address}
			/>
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
