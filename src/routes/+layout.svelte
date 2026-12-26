<script lang="ts">
	import './layout.css';
	import '#lib/install.svelte.ts';
	import Toaster from '#lib/components/Toaster.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<Toaster />
