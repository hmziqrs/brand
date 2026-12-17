<script lang="ts">
	import { createRawSnippet, onDestroy, type Snippet } from 'svelte';
	import { brandSite, setBrandSite } from '$brand/site.js';
	import site from '../../../../../../astro-app/src/site.ts';
	import { markupFunction } from '../../../../../../../packages/brand-roster/markup-functions.ts';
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
	const voidTags = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'];
	const rootCount = (html: string) => {
		let depth = 0;
		let roots = 0;
		for (const [, closing, name, selfClosing] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>/g)) {
			if (closing) {
				depth -= 1;
				continue;
			}
			if (depth === 0) roots += 1;
			if (!selfClosing && !voidTags.includes(name.toLowerCase())) depth += 1;
		}
		return roots;
	};
	const fromPush = (fn: (renderer: { push(html: string): void }) => void) =>
		createRawSnippet(() => ({
			render: () => {
				let html = '';
				fn({ push: (h: string) => { html += h; } });
				return rootCount(html) === 1 ? html : `<div style="display:contents">${html}</div>`;
			}
		}));
	const withSnippets = (value: ReturnType<typeof markupFunction>) =>
		Array.isArray(value)
			? value.map((item) => ({ ...item, content: fromPush(item.content) }))
			: value;
	const raw = (markup: string) =>
		((anchor: unknown) => render(anchor, typeof window === 'undefined' ? markup : () => markup)) as unknown as Snippet;

	const extra = $derived({
		...Object.fromEntries(Object.entries(data.functions).map(([key, name]) => [key, withSnippets(markupFunction(name))])),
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
