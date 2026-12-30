<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { brandkit_kit_post_empty } from "$paraglide/messages/brandkit_kit_post_empty.js";
	import { brandkit_kit_post_read } from "$paraglide/messages/brandkit_kit_post_read.js";
	import { cn } from "$brand/brand-utils.js";
	import { artFor } from "@hmziqrs/brand-core/motion/line-art";
	import { coverSizes } from "@hmziqrs/brand-core/recipes";
	import EmptyState from "$brand/blocks/site/empty-state.svelte";
	import PictureCard from "$brand/components/picture-card.svelte";
	import PostCard from "./post-card.svelte";
	import PostMeta from "./post-meta.svelte";
	import type { PostItem } from "./types.js";
	import type { PostListProps } from "@hmziqrs/brand-core/props";

	let {
		posts,
		variant = "cards",
		tone,
		empty: emptyProp,
		labels,
		lead = false,
		leadAs,
		columns = 3,
		as = "h3",
		promote = false,
		pictureClass,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & PostListProps & { class?: string } = $props();

	const searchable = (post: PostItem) => `${post.title} ${post.summary ?? ""} ${(post.tags ?? []).join(" ")}`.toLowerCase();
	const art = (post: PostItem) => post.art ?? artFor(post.href ?? post.title);
	const first = $derived<PostItem | undefined>(posts[0]);
	const none = $derived(posts.length === 0);
	const others = $derived(lead ? posts.slice(1) : posts);
	const leadHeading = $derived(leadAs ?? as);
	const itemHeading = $derived(as === "h1" ? "h2" : as);
	const empty = $derived(emptyProp ?? labels?.empty ?? brandkit_kit_post_empty());
	const readLabel = $derived(labels?.read ?? brandkit_kit_post_read());
	const grid = $derived(columns === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3");
</script>

{#if variant === "pictures"}
	<div {...rest} data-slot="post-list" data-variant={variant} class={cn("flex flex-col gap-16", className)}>
		{#if lead && first}
			<div data-post data-topic={first.topic} data-search={searchable(first)} class="flex min-w-0">
				<PictureCard title={first.title} summary={first.summary} image={first.cover} sizes={coverSizes.wide} art={art(first)} href={first.href} as={leadHeading} size="xl" more={readLabel} loading="eager" fetchpriority="high" {pictureClass} class="w-full">
					{#snippet head()}<PostMeta post={first} {tone} link={false} />{/snippet}
				</PictureCard>
			</div>
		{/if}
		{#if others.length > 0}
			<div class={cn("grid gap-x-6 gap-y-12", grid)}>
				{#each others as post, i (i)}
					<div data-post data-topic={post.topic} data-search={searchable(post)} class="flex min-w-0">
						<PictureCard title={post.title} summary={post.summary} image={post.cover} sizes={columns === 2 ? coverSizes.half : coverSizes.third} art={art(post)} href={post.href} as={itemHeading} {pictureClass} class="w-full">
							{#snippet head()}<PostMeta {post} {tone} link={false} />{/snippet}
						</PictureCard>
					</div>
				{/each}
			</div>
		{/if}
		<div data-empty hidden={!none}>
			<EmptyState size="inline" title={empty} />
		</div>
	</div>
{:else if promote}
	<div {...rest} data-slot="post-list" data-variant={variant} data-promote class={cn("flex flex-col", className)}>
		{#each posts as post, i (i)}
			<div data-lead={i} data-topic={post.topic} data-search={searchable(post)} hidden={i !== 0} class="contents">
				<PostCard {post} featured more={readLabel} {tone} />
			</div>
		{/each}
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each posts as post, i (i)}
				<div data-rest={i} hidden={i === 0} class="contents">
					<PostCard {post} more={readLabel} {tone} />
				</div>
			{/each}
		</div>
		<div data-empty hidden={!none}>
			<EmptyState size="inline" title={empty} />
		</div>
	</div>
{:else}
	<div {...rest} data-slot="post-list" data-variant={variant} class={cn("flex flex-col", className)}>
		{#if first}<PostCard post={first} featured more={readLabel} {tone} />{/if}
		{#if posts.length > 1}
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each posts.slice(1) as post, i (i)}
					<PostCard {post} more={readLabel} {tone} />
				{/each}
			</div>
		{/if}
		<div data-empty hidden={!none}>
			<EmptyState size="inline" title={empty} />
		</div>
	</div>
{/if}
