<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { canShare, shareHref, shareOrder, socialIcon, socialLabel, socialPlatforms } from "@hmziq/brand-core/social";
	import { focusRing } from "@hmziq/brand-core/recipes";
	import { brandSite, brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import LinkBar from "$brand/blocks/site/link-bar.svelte";
	import CopyButton from "$brand/components/copy-button.svelte";
	import SocialIcon from "$brand/components/social-icon.svelte";
	import type { ShareBarProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		url,
		title,
		variant = "bar",
		hover = "text",
		label = t.share.label,
		via = brandSite().handle("x"),
		more = t.share.more,
		networks: platforms = shareOrder,
		class: className,
	}: ShareBarProps & { class?: string } = $props();

	const networks = $derived(
		platforms.filter(canShare).map((platform) => ({
			platform,
			name: socialLabel(platform),
			on: fill(t.share.on, { name: socialLabel(platform) }),
			written: socialIcon(platform).kind === "name",
			href: shareHref(platform, { url, title, via }),
			tone: socialPlatforms[platform].tone,
		})),
	);

	const hoverClasses: Record<string, string> = {
		text: "hover:text-foreground",
		blue: "hover:text-blue",
		orange: "hover:text-orange",
		red: "hover:text-red",
		teal: "hover:text-teal",
	};
	const hoverClass = (tone: string | undefined) => hoverClasses[hover === "brand" && tone && hoverClasses[tone] ? tone : "text"];
	const round = (written: boolean) =>
		cn(
			"inline-flex h-9 items-center justify-center rounded-full border text-foreground no-underline transition-colors hover:border-foreground/45 motion-reduce:transition-none",
			focusRing,
			written ? "px-4 text-sm font-medium" : "w-9",
		);
</script>

{#if variant === "bar"}
	<div data-slot="share-bar" data-variant={variant} class={cn("flex flex-col gap-4 border-t pt-6", className)}>
		<h3 class="text-sm font-medium text-muted-foreground">{label}</h3>
		<LinkBar {url} />
		<div class="flex flex-wrap items-center gap-2">
			<span class="mr-2 text-sm text-muted-foreground">{more}</span>
			{#each networks as n (n.platform)}
				<a href={n.href} target="_blank" rel="noopener noreferrer" aria-label={n.on} title={n.on} class={cn(round(n.written), hoverClass(n.tone))}>
					<SocialIcon platform={n.platform} class={n.written ? "text-sm" : undefined} />
				</a>
			{/each}
		</div>
	</div>
{:else if variant === "tiles"}
	<div data-slot="share-bar" data-variant={variant} aria-label={label} class={cn("flex flex-wrap items-center gap-2", className)}>
		<CopyButton text={url} label={t.share.copy} />
		{#each networks as n (n.platform)}
			<a
				href={n.href}
				target="_blank"
				rel="noopener noreferrer"
				class={cn(
					"inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium text-muted-foreground no-underline transition-colors hover:border-foreground/45 motion-reduce:transition-none",
					focusRing,
					hoverClass(n.tone),
				)}
			>
				{#if !n.written}<SocialIcon platform={n.platform} />{/if}
				{n.name}
			</a>
		{/each}
	</div>
{:else if variant === "rings"}
	<div data-slot="share-bar" data-variant={variant} aria-label={label} class={cn("flex flex-wrap items-center gap-2", className)}>
		{#each networks as n (n.platform)}
			<a href={n.href} target="_blank" rel="noopener noreferrer" aria-label={n.on} title={n.on} class={cn(round(n.written), hoverClass(n.tone))}>
				<SocialIcon platform={n.platform} class={n.written ? "text-sm" : undefined} />
			</a>
		{/each}
	</div>
{:else}
	<p data-slot="share-bar" data-variant={variant} class={cn("text-sm", className)}>
		{t.share.sentence}
		{#each networks as n, i (n.platform)}
			{#if i > 0}{i === networks.length - 1 ? `, ${t.share.or} ` : ", "}{/if}<a href={n.href} target="_blank" rel="noopener noreferrer" class={cn("rounded-sm font-medium text-primary underline underline-offset-3 transition-colors motion-reduce:transition-none", focusRing, hoverClass(n.tone))}>{n.name}</a>
		{/each}
		.
	</p>
{/if}
