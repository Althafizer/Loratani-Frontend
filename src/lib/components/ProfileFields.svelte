<script lang="ts">
	import { GENDERS } from '#lib/user.ts';
	import Field from './Field.svelte';

	type Name = 'full_name' | 'email' | 'gender' | 'birthday' | 'address';
	let {
		values,
		errors
	}: {
		values?: Record<Name, string | null>;
		errors?: Partial<Record<Name, string>>;
	} = $props();
</script>

<!-- Isian data diri, dipakai di halaman daftar dan ubah profil. -->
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
	hint="dipakai untuk masuk"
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
	{#each Object.entries(GENDERS) as [value, label] (value)}
		<label class="choice">
			<input
				type="radio"
				name="gender"
				{value}
				required
				checked={values?.gender === value}
			/>{label}
		</label>
	{/each}
	{#if errors?.gender}
		<p id="gender-error" class="font-semibold text-danger">{errors.gender}</p>
	{/if}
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
