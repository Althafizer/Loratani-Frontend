<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { sentencesOf } from '#lib/speech.ts';
	import Icon from './Icon.svelte';

	let { text }: { text: string } = $props();

	let voice = $state.raw<SpeechSynthesisVoice>();
	let speaking = $state(false);
	/** Bacaan yang dihentikan masih mengirim kejadian belakangan; hanya yang terakhir didengar. */
	let run = 0;

	function stop(): void {
		run++;
		speaking = false;
		// Tidak semua browser punya pembaca suara.
		window.speechSynthesis?.cancel();
	}

	function start(): void {
		stop();
		const current = run;
		const parts = sentencesOf(text).map((sentence) => {
			const part = new SpeechSynthesisUtterance(sentence);
			part.voice = voice!;
			part.lang = 'id-ID';
			part.rate = 0.9;
			part.onerror = () => current === run && stop();
			return part;
		});
		parts.at(-1)!.onend = () => current === run && stop();
		speaking = true;
		for (const part of parts) window.speechSynthesis.speak(part);
	}

	onMount(() => {
		const synth = window.speechSynthesis;
		if (!synth) return;
		const find = () => {
			// Android lama menulis bahasa Indonesia sebagai "in".
			const voices = synth.getVoices().filter(({ lang }) => /^(id|in)([-_]|$)/i.test(lang));
			// Suara yang ada di HP tetap jalan saat sinyal lemah.
			voice = voices.find(({ localService }) => localService) ?? voices[0];
		};
		find();
		synth.addEventListener('voiceschanged', find);
		window.addEventListener('pagehide', stop);
		return () => {
			synth.removeEventListener('voiceschanged', find);
			window.removeEventListener('pagehide', stop);
			stop();
		};
	});
	beforeNavigate(stop);
</script>

<!-- Tanpa suara Indonesia angkanya dibaca keliru, jadi tombolnya tidak ditampilkan. -->
{#if voice}
	<button type="button" class="btn-stack" onclick={speaking ? stop : start}>
		<Icon name={speaking ? 'stop' : 'speaker'} />{speaking ? 'Berhenti' : 'Dengarkan'}
	</button>
{/if}
