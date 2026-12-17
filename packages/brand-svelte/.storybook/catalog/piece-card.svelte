<script module lang="ts">
	const watchers = new Map<Element, (visible: boolean) => void>();
	let observer: IntersectionObserver | undefined;

	const watch = (node: Element, onChange: (visible: boolean) => void) => {
		observer ??= new IntersectionObserver(
			(entries) => {
				for (const entry of entries) watchers.get(entry.target)?.(entry.isIntersecting);
			},
			{ rootMargin: "50% 0px" },
		);
		watchers.set(node, onChange);
		observer.observe(node);
		return () => {
			observer?.unobserve(node);
			watchers.delete(node);
		};
	};
</script>

<script lang="ts">
	import { addons } from "storybook/preview-api";
	import { SELECT_STORY } from "storybook/internal/core-events";
	import Tag from "../../src/lib/components/tag.svelte";
	import { managerUrl, previewUrl, type CatalogPiece } from "./roster";

	let {
		piece,
		frame,
		globals,
		level,
		showJob = false,
	}: {
		piece: CatalogPiece;
		frame: { width: number; height: number };
		globals: Record<string, string | undefined>;
		level: 3 | 4;
		showJob?: boolean;
	} = $props();

	let visible = $state(false);
	let loaded = $state(false);
	let boxWidth = $state(0);

	const scale = $derived(boxWidth ? boxWidth / frame.width : 0);
	const href = $derived(managerUrl(piece.story, globals));
	const src = $derived(previewUrl(piece.story, globals));

	function openStory(event: MouseEvent) {
		event.stopPropagation();
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || window.parent === window) return;
		event.preventDefault();
		addons.getChannel().emit(SELECT_STORY, { storyId: piece.story });
	}

	$effect(() => {
		if (!visible) loaded = false;
	});
</script>

<article class="card">
	<div
		class="frame"
		style:aspect-ratio="{frame.width} / {frame.height}"
		bind:clientWidth={boxWidth}
		{@attach (node) => watch(node, (next) => (visible = next))}
	>
		{#if visible && scale}
			<iframe
				title="{piece.name} preview"
				{src}
				loading="lazy"
				tabindex="-1"
				class:loaded
				style:width="{frame.width}px"
				style:height="{frame.height}px"
				style:transform="scale({scale})"
				onload={() => (loaded = true)}
			></iframe>
		{/if}
		<a class="cover" {href} target="_top" onclick={openStory} tabindex="-1" aria-hidden="true"></a>
	</div>
	<div class="body">
		<svelte:element this={level === 3 ? "h3" : "h4"} class="name"><a {href} target="_top" onclick={openStory}>{piece.name}</a></svelte:element>
		{#if showJob}<Tag>{piece.task}</Tag>{/if}
		{#if piece.visual}<p class="visual">{piece.visual}</p>{/if}
		{#if piece.reason}
			<details class="reason">
				<summary>Why this one</summary>
				<p>{piece.reason}</p>
			</details>
		{/if}
	</div>
</article>

<style>
	.card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius-card);
		background: var(--card);
		color: var(--card-foreground);
	}

	.frame {
		position: relative;
		overflow: hidden;
		border-bottom: 1px solid var(--border);
		background: var(--muted);
	}

	iframe {
		position: absolute;
		top: 0;
		left: 0;
		border: 0;
		background: var(--background);
		transform-origin: 0 0;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	iframe.loaded {
		opacity: 1;
	}

	.cover {
		position: absolute;
		inset: 0;
	}

	.body {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.375rem;
		padding: 0.75rem 1rem 1rem;
	}

	.name {
		margin: 0;
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.name a {
		color: inherit;
		text-decoration: none;
		border-radius: var(--radius-chip);
	}

	.name a:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.name a:focus-visible,
	.reason summary:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
	}

	.visual {
		margin: 0;
		font-size: 0.8125rem;
		line-height: 1.45;
		color: var(--muted-foreground);
	}

	.reason {
		font-size: 0.8125rem;
		color: var(--muted-foreground);
	}

	.reason summary {
		cursor: pointer;
		width: fit-content;
		border-radius: var(--radius-chip);
		color: var(--foreground);
	}

	.reason p {
		margin: 0.25rem 0 0;
		line-height: 1.45;
	}

	@media (prefers-reduced-motion: reduce) {
		iframe {
			transition: none;
		}
	}
</style>
