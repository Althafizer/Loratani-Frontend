<script lang="ts">
	import { resolve } from '$app/paths';
	import { ageLabel } from '#lib/condition.ts';
	import { STATUS_LOOKS, TONES } from '#lib/looks.ts';
	import { isStale, STATUS_LABELS, type Plot, type PlotStatus, type Task } from '#lib/plot.ts';
	import Icon from './Icon.svelte';

	let {
		plot,
		status,
		task,
		waiting,
		today
	}: {
		plot: Plot;
		status: PlotStatus;
		task?: Task;
		/** Yang ditunggu sesudah semua sarannya ditandai. */
		waiting?: string;
		today: string;
	} = $props();

	const look = $derived(STATUS_LOOKS[status]);
	const latest = $derived(plot.conditions.at(0));
	const note = $derived.by(() => {
		const age = latest && ageLabel(latest.input_date, today).toLowerCase();
		if (waiting) return waiting;
		if (!task) return age && `Diukur ${age}`;
		if (!latest || !isStale(latest, today)) return task.title;
		return task.measure
			? `${task.title}, terakhir ${age}`
			: `${task.title}. Diukur ${age}, ukur lagi dulu.`;
	});
</script>

<!-- Satu petak dalam daftar ringkas. Seluruh barisnya bisa dipencet. -->
<a
	href={task?.measure
		? resolve('/(app)/zona/[id]/catat', { id: plot.id })
		: resolve(task ? '/(app)/zona/[id]#saran' : '/(app)/zona/[id]', { id: plot.id })}
	class="mx-2 my-1 flex min-h-19 items-center gap-3.5 rounded-2xl px-3 py-2.5 hover:bg-selected focus-visible:-outline-offset-3"
>
	<span
		class={[
			'flex size-12 shrink-0 items-center justify-center rounded-2xl',
			TONES[look.tone].color
		]}
	>
		<Icon name={look.icon} />
	</span>
	<span class="flex min-w-0 flex-1 flex-col gap-0.5 leading-snug break-words">
		<b class="text-lg leading-snug">{plot.name}</b>
		<span class={['font-semibold', look.ink]}>{STATUS_LABELS[status]}</span>
		{#if note}<span class="held:invisible">{note}</span>{/if}
	</span>
	<Icon name="next" class="size-6 text-muted" />
</a>
