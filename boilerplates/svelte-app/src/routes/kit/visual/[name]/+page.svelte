<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { brandSite, setBrandSite } from '$brand/site.js';
	import site from '../../../../../../astro-app/src/site.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const previous = brandSite();
	setBrandSite(site);
	onDestroy(() => setBrandSite(previous));

	const pieces = import.meta.glob(
		['../../../../../../../packages/brand-svelte/src/lib/**/*.svelte', '!../../../../../../../packages/brand-svelte/src/lib/**/*.stories.svelte'],
		{ eager: true, import: 'default' }
	) as Record<string, import('svelte').Component<Record<string, unknown>>>;

	const render = (anchor: unknown, markup: unknown) => (markup_snippet as unknown as (anchor: unknown, markup: unknown) => void)(anchor, markup);
	const raw = (markup: string) =>
		((anchor: unknown) => render(anchor, typeof window === 'undefined' ? markup : () => markup)) as unknown as Snippet;
	const evaluate = (source: string): unknown =>
		new Function('raw', `return (${source.replace(/\(\$\$renderer\)\s*=>\s*\{\s*\$\$renderer\.push\(("(?:[^"\\]|\\.)*")\);\s*\}/g, 'raw($1)')})`)(raw);

	const extra = $derived({
		...Object.fromEntries(Object.entries(data.functions).map(([key, source]) => [key, evaluate(source)])),
		...Object.fromEntries(
			Object.entries(data.slots).map(([slot, html]) => [
				slot === 'default' ? 'children' : slot,
				raw(html)
			])
		)
	});

	const Piece = $derived(pieces[`../../../../../../../packages/brand-svelte/src/lib/${data.file}`]);
</script>

{#snippet markup_snippet(markup: string)}{@html markup}{/snippet}

<main>
	<div data-visual class="mx-auto w-full max-w-3xl p-8">
		{#if data.wrap === 'row'}
			<table class="w-full"><thead><tr><Piece {...data.props} {...extra} /></tr></thead></table>
		{:else if data.wrap === 'body'}
			<table class="w-full"><tbody><Piece {...data.props} {...extra} /></tbody></table>
		{:else}
			<Piece {...data.props} {...extra} />
		{/if}
	</div>
</main>
