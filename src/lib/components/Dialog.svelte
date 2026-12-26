<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		open = $bindable(),
		label,
		sheet = false,
		onclosed,
		children
	}: {
		open: boolean;
		label: string;
		sheet?: boolean;
		/** Dipanggil sesudah tertutup dengan cara apa pun, termasuk tombol Esc. */
		onclosed?: () => void;
		children: Snippet;
	} = $props();

	let dialog: HTMLDialogElement;

	$effect(() => {
		if (open) dialog.showModal();
		else dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	aria-label={label}
	onclose={() => {
		open = false;
		onclosed?.();
	}}
	class={[
		'max-w-[480px] bg-white p-5 text-ink backdrop:bg-ink/60',
		sheet
			? 'mx-auto mt-auto mb-0 w-full rounded-t-[28px] pb-7'
			: 'm-auto w-[calc(100%-2.5rem)] rounded-[28px]'
	]}
>
	{#if open}{@render children()}{/if}
</dialog>
