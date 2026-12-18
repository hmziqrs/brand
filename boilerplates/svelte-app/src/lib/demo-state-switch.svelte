<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import TabStrip from '$brand/components/tab-strip.svelte';
	import { demoStates, readDemoState } from './demo-state.svelte.js';

	let value = $derived(readDemoState(page.url.searchParams.get('state')));

	function change(next: string) {
		const url = new URL(page.url.href);
		if (next === 'normal') url.searchParams.delete('state');
		else url.searchParams.set('state', next);
		goto(url.pathname + url.search + url.hash, { reset: false });
	}
</script>

<TabStrip variant="segmented" driver="pressed"
	label="Demo state"
	{value}
	onvaluechange={change}
	class="max-md:flex-nowrap"
	items={demoStates.map((state) => ({ value: state, label: state }))}
/>
