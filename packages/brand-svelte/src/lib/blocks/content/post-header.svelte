<script lang="ts">
	import type { PostHeaderProps } from "@hmziq/brand-core/props";
	import * as recipes from "@hmziq/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import Container from "$brand/blocks/site/container.svelte";
	import LineArt from "$brand/components/line-art.svelte";
	import Tag from "$brand/components/tag.svelte";
	import Byline from "./byline.svelte";
	import PostMeta from "./post-meta.svelte";

	let {
		title,
		lede: ledeProp,
		summary,
		date,
		updated,
		readingTime,
		minutes,
		topic,
		tone,
		topicHref,
		author: authorProp,
		tags = [],
		cover,
		art,
		width: widthProp,
		layout,
		align = "rail",
		coverMode = "frame",
		back: _back,
		class: className,
	}: PostHeaderProps & { class?: string } = $props();

	const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
	const lede = $derived(ledeProp ?? summary);
	const width = $derived(widthProp ?? layout ?? "narrow");
	const wide = $derived(width === "wide");
	const rail = $derived(wide && align === "rail");
	const author = $derived(authorProp === false ? undefined : (authorProp ?? brandSite().author));
	const postTone = $derived(typeof tone === "function" ? (topic ? tone(topic) : undefined) : tone);
	const picture = $derived(Boolean(cover || art));
	const band = $derived(coverMode === "band" && picture);
	const meta = $derived({ title, date, updated, readingTime, minutes, topic, tone: postTone });
	const coverSrc = $derived(cover ? (typeof cover.src === "string" ? brandSite().link(cover.src) : cover.src.src) : undefined);
	const coverWidth = $derived(cover ? (cover.width ?? (typeof cover.src === "string" ? 1200 : cover.src.width)) : undefined);
	const coverHeight = $derived(cover ? (cover.height ?? (typeof cover.src === "string" ? 675 : cover.src.height)) : undefined);
</script>

<header data-slot="post-header" data-width={width} data-align={wide ? align : undefined} data-cover-mode={picture ? coverMode : undefined} class={className}>
	<Container size={wide ? "wide" : "narrow"}>
		<div class={cn(rail && recipes.rail)}>
			<div class={cn("flex min-w-0 flex-col", rail && "lg:col-start-2")}>
				<h1 class={join(recipes.type.headline, "text-foreground", wide && !rail && "max-w-[30ch]")}>{title}</h1>
				{#if lede}<p class={join("mt-5", recipes.type.lede, wide && !rail && "max-w-[62ch]")}>{lede}</p>{/if}
				<PostMeta post={meta} {topicHref} class="mt-6" />
				{#if author || tags.length > 0}
					<div class="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
						{#if author}<Byline {author} socials={false} />{/if}
						{#if tags.length > 0}
							<p class="flex flex-wrap gap-2">
								{#each tags as t (t.label)}<Tag href={t.href}>#{t.label}</Tag>{/each}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>
		{#if picture && !band}
			<figure data-slot="post-cover" class={cn("relative mt-12 overflow-hidden rounded-xl bg-background ring-1 ring-foreground/10 md:mt-16", !cover && "aspect-[16/10] sm:aspect-[2/1]", !cover && wide && "lg:aspect-[5/2]")}>
				{#if cover}
					<img
						data-slot="themed-image"
						src={coverSrc}
						alt={cover.alt}
						width={coverWidth}
						height={coverHeight}
						loading="eager"
						fetchpriority="high"
						class={cn("block h-auto max-h-[38rem] w-full object-cover", cover.lineArt && "invert dark:invert-0")}
					/>
				{:else if art}
					<LineArt kind={art} fit />
				{/if}
			</figure>
		{/if}
	</Container>
</header>
{#if band}
	<div data-post-cover-sentinel aria-hidden="true" class="mt-10 md:mt-16"></div>
	<figure data-slot="post-cover" data-cover-mode="band" data-line-art-host class="border-y border-border">
		<div class="absolute inset-0 overflow-clip">
			<div data-post-cover-media class="absolute inset-0">
				{#if cover}
					<img
						data-slot="themed-image"
						src={coverSrc}
						alt={cover.alt}
						width={coverWidth}
						height={coverHeight}
						loading="eager"
						fetchpriority="high"
						class={cn("block size-full object-cover", cover.lineArt && "invert dark:invert-0")}
					/>
				{:else if art}
					<LineArt kind={art} fit />
				{/if}
			</div>
		</div>
		<div data-post-cover-strip aria-hidden="true" class="absolute inset-0 flex items-end bg-background/40 backdrop-blur-md backdrop-saturate-150">
			<div class="h-(--cover-keep) w-full">
				<div class="mx-auto flex h-full w-full max-w-[82rem] items-center px-6">
					<p class="truncate text-sm font-medium text-foreground">{title}</p>
				</div>
			</div>
		</div>
	</figure>
{/if}

<style>
	:global(:where(:has(> [data-slot="post-cover"][data-cover-mode="band"]))) {
		--cover-h: clamp(11rem, 60vw, 20rem);
		--cover-keep: 2.75rem;
		--cover-travel: calc(var(--cover-h) - var(--cover-keep));
		--post-pin: var(--cover-keep);
		/* Ends the moment the band lets go of the nav, at the end of the stage. */
		view-timeline: --post-stage block;
		view-timeline-inset: calc(var(--nav-h, 0px) + var(--cover-keep)) 0px;
	}
	/* Scoped at the root so the sticky nav can follow the band too. */
	:global(html:has([data-slot="post-cover"][data-cover-mode="band"])) {
		timeline-scope: --post-cover, --post-stage;
	}
	@media (min-width: 768px) {
		:global(:where(:has(> [data-slot="post-cover"][data-cover-mode="band"]))) {
			--cover-h: clamp(15rem, 56vh, 38rem);
		}
	}
	:global(html:has([data-slot="post-cover"][data-cover-mode="band"])) {
		scroll-padding-top: 2.75rem;
	}

	[data-post-cover-sentinel] {
		height: var(--cover-travel);
		margin-bottom: calc(var(--cover-travel) * -1);
		pointer-events: none;
		view-timeline: --post-cover block;
		view-timeline-inset: var(--nav-h, 0px) 0px;
	}

	[data-slot="post-cover"][data-cover-mode="band"] {
		background-color: var(--background);
		position: sticky;
		top: calc(var(--nav-h, 0px) - var(--cover-travel));
		z-index: 20;
		height: var(--cover-h);
	}

	[data-post-cover-strip] {
		opacity: 0;
	}

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			[data-slot="post-cover"][data-cover-mode="band"],
			[data-post-cover-media],
			[data-post-cover-strip] {
				animation-timing-function: linear;
				animation-fill-mode: both;
				animation-timeline: --post-cover;
				animation-range: exit 0% exit 100%;
			}
			[data-post-cover-media] {
				animation-name: post-cover-drift;
				will-change: transform;
			}
			[data-post-cover-strip] {
				animation-name: post-cover-strip;
			}
			[data-slot="post-cover"][data-cover-mode="band"] {
				animation-name: post-cover-ground;
			}
			/* Pinned, the strip's glass runs up under the nav and the nav's own glass
			   clears: one blurred surface, no seam where two blurs would meet. */
			:global(html:has([data-slot="post-cover"][data-cover-mode="band"]) [data-slot="nav-bar"][data-sticky]:not([data-variant="floating"])) {
				animation-name: post-nav-clear, post-nav-glass;
				animation-timing-function: linear;
				animation-fill-mode: both;
				animation-timeline: --post-cover, --post-stage;
				animation-range:
					exit 55% exit 100%,
					exit 97% exit 100%;
			}
		}
	}

	@keyframes post-cover-drift {
		55% {
			opacity: 1;
		}
		to {
			opacity: 0;
			transform: translateY(calc(var(--cover-travel) / 2));
		}
	}

	/* Pinned, the band is clear: the nav and the title strip are one glass over the body. */
	@keyframes post-cover-ground {
		0%,
		55% {
			background-color: var(--background);
		}
		100% {
			background-color: transparent;
		}
	}

	/* The band has scrolled away: the nav takes its own glass back. */
	@keyframes -global-post-nav-glass {
		to {
			background-color: color-mix(in oklab, var(--background) 40%, transparent);
			-webkit-backdrop-filter: blur(var(--blur-md, 12px)) saturate(1.5);
			backdrop-filter: blur(var(--blur-md, 12px)) saturate(1.5);
		}
	}

	@keyframes -global-post-nav-clear {
		to {
			background-color: transparent;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
	}

	@keyframes post-cover-strip {
		0%,
		55% {
			opacity: 0;
		}
		100% {
			opacity: 1;
		}
	}
</style>
