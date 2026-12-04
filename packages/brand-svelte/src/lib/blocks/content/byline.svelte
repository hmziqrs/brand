<script lang="ts">
	import { brandSite, brandStrings } from "$brand/site.js";
	import { fill } from "@hmziq/brand-core/strings";
	import { platformOf, socialIcon, socialLabel } from "@hmziq/brand-core/social";
	import type { BylineProps } from "@hmziq/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";
	import { focusRing, type } from "@hmziq/brand-core/recipes";
	import Link from "@lucide/svelte/icons/link";
	import Mail from "@lucide/svelte/icons/mail";
	import Rss from "@lucide/svelte/icons/rss";
	import { cn } from "$brand/utils.js";
	import Mark from "$brand/components/mark.svelte";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import { Button } from "$brand/ui/button/index.js";

	type Author = NonNullable<BylineProps["author"]>;
	type Social = NonNullable<Author["socials"]>[number];

	const t = brandStrings();
	const lines = { mail: Mail, rss: Rss, link: Link } as const;

	let {
		author: authorProp,
		label = t.post.writtenBy,
		socials: showSocials = true,
		name,
		symbol,
		links,
		class: className,
		...rest
	}: BylineProps & Omit<HTMLAttributes<HTMLDivElement>, keyof BylineProps> = $props();

	const legacy: Author | undefined = $derived(
		name
			? {
					name,
					symbol,
					socials: links?.map((l): Social => ({ platform: platformOf(l.label) ?? platformOf(l.href) ?? "link", href: l.href, label: l.label })),
				}
			: undefined,
	);
	const author: Author | undefined = $derived(authorProp ?? legacy ?? brandSite().author);
	const markSymbol = $derived(author?.symbol ?? (author ? author.name.slice(0, 1).toUpperCase() + author.name.slice(1, 2).toLowerCase() : ""));
	const socials: readonly Social[] = $derived(showSocials ? (author?.socials ?? []) : []);
	const avatar = $derived(author?.avatar);
	const avatarSrc = $derived(avatar ? (typeof avatar.src === "string" ? brandSite().link(avatar.src) : avatar.src.src) : undefined);
</script>

{#if author}
	<div data-slot="byline" class={cn("flex flex-wrap items-center gap-x-3 gap-y-3", className)} {...rest}>
		<span class="flex min-w-0 items-center gap-3">
			{#if avatar && avatarSrc}
				<img
					data-slot="themed-image"
					src={avatarSrc}
					alt={avatar.alt}
					width={36}
					height={36}
					loading="lazy"
					decoding="async"
					class={cn("size-9 shrink-0 rounded-full object-cover ring-1 ring-border", avatar.lineArt && "invert dark:invert-0")}
				/>
			{:else}
				<Mark symbol={markSymbol} size={36} />
			{/if}
			<span class="flex min-w-0 flex-col gap-1 leading-tight">
				<span class={type.label}>{label}</span>
				{#if author.href}
					<a href={author.href} class={cn("w-fit rounded-sm text-sm font-medium text-foreground transition-colors hover:text-primary motion-reduce:transition-none", focusRing)}>
						{author.name}
					</a>
				{:else}
					<span class="text-sm font-medium text-foreground">{author.name}</span>
				{/if}
			</span>
		</span>
		{#if socials.length > 0}
			<span class="flex items-center gap-1">
				<span class="mx-2 h-6 w-px bg-border" aria-hidden="true"></span>
				{#each socials as s (s.href)}
					{@const glyph = socialIcon(s.platform)}
					{@const words = fill(t.post.authorOn, { name: author.name, platform: s.label ?? socialLabel(s.platform) })}
					<Button
						href={s.href}
						target="_blank"
						rel="noopener noreferrer"
						variant="ghost"
						size={glyph.kind === "name" ? "sm" : "icon-sm"}
						aria-label={words}
						title={words}
						class="text-muted-foreground hover:text-foreground"
					>
						<span
							data-slot="social-icon"
							data-platform={s.platform}
							data-kind={glyph.kind}
							aria-hidden="true"
							class={cn("inline-flex shrink-0 items-center", glyph.kind === "name" && "text-sm font-medium")}
						>
							{#if glyph.kind === "logo"}
								<BrandIcon icon={{ path: glyph.path }} class={glyph.size} />
							{:else if glyph.kind === "line"}
								{@const Line = lines[glyph.icon]}
								<Line class={cn("lucide", glyph.size)} aria-hidden="true" />
							{:else}
								{glyph.text}
							{/if}
						</span>
					</Button>
				{/each}
			</span>
		{/if}
	</div>
{/if}
