<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		title,
		confirm,
		sending,
		children
	}: {
		label: string;
		title: string;
		confirm: string;
		sending: boolean;
		children: Snippet;
	} = $props();

	const id = $props.id();
	let dialog: HTMLDialogElement;
</script>

<!--
	Dipasang di dalam form. Tombol pembuka sengaja bertipe submit dan berada paling atas, supaya
	menekan Enter di isian ikut membuka konfirmasi, bukan langsung mengirim.
-->
<button
	disabled={sending}
	class="btn-danger"
	onclick={(event) => {
		event.preventDefault();
		if (event.currentTarget.form?.reportValidity()) dialog.showModal();
	}}
>
	{sending ? 'Memproses…' : label}
</button>

<dialog
	bind:this={dialog}
	aria-labelledby="{id}-title"
	class="m-auto w-[calc(100%-2.5rem)] max-w-[400px] rounded-[20px] bg-white p-5 text-ink backdrop:bg-ink/60"
>
	<div class="flex flex-col gap-4">
		<h2 id="{id}-title" class="text-[22px] leading-tight font-bold">{title}</h2>
		<div class="text-base text-muted">{@render children()}</div>
		<!-- Batal lebih dulu agar menjadi fokus awal. -->
		<button type="button" class="btn-outline" onclick={() => dialog.close()}>Batal</button>
		<button class="btn-danger" onclick={() => dialog.close()}>{confirm}</button>
	</div>
</dialog>
