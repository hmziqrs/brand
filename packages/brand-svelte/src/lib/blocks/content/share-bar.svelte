<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { brandSite, brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import LinkBar from "$brand/blocks/site/link-bar.svelte";
	import CopyButton from "$brand/components/copy-button.svelte";
	import { shareNetworks } from "./share-icons.js";

	const t = brandStrings();

	let {
		/** The page's own address. */
		url,
		title,
		variant = "bar",
		/** `text` (the default) or `brand`: the color the logos take on hover. */
		hover = "text",
		/** The words above the buttons, for `bar`. */
		label = t.share.label,
		/** The X handle to credit in an X share (without @). Left out, the X link credits no one. */
		/** The X handle credited on X shares. Default: the site config's X handle; none when it has none. */
		via = brandSite().handle("x"),
		class: className,
	}: { url: string; title: string; via?: string; variant?: "bar" | "tiles" | "rings" | "sentence"; hover?: "text" | "brand"; label?: string; class?: string } = $props();

	const networks = $derived(shareNetworks.map((n) => ({ ...n, href: n.href(url, title, via) })));

	const hoverClasses: Record<string, string> = {
		text: "hover:text-foreground",
		blue: "hover:text-blue",
		orange: "hover:text-orange",
		red: "hover:text-red",
		teal: "hover:text-teal",
	};
	const hoverClass = (tone: string | undefined) => hoverClasses[hover === "brand" && tone ? tone : "text"];
</script>

{#if variant === "bar"}
	<div data-slot="share-bar" data-variant={variant} class={cn("flex flex-col gap-3.5 border-t pt-6", className)}>
		<h3 class="text-sm font-medium text-muted-foreground">{label}</h3>
		<LinkBar {url} />
		<div class="flex flex-wrap items-center gap-2">
			<span class="mr-1.5 text-[0.8125rem] text-muted-foreground">{t.share.more}</span>
			{#each networks as n (n.name)}
				<a
					href={n.href}
					target="_blank"
					rel="noopener"
					aria-label={fill(t.share.on, { name: n.name })}
					title={fill(t.share.on, { name: n.name })}
					class={cn("grid size-9 place-items-center rounded-full border text-foreground! no-underline transition-colors hover:border-foreground/45", hoverClass(n.tone))}
				>
					<BrandIcon icon={{ path: n.icon }} class="size-3.75" />
				</a>
			{/each}
		</div>
	</div>
{:else if variant === "tiles"}
	<div data-slot="share-bar" data-variant={variant} class={cn("flex flex-wrap items-center gap-2", className)}>
		<CopyButton text={url} label={t.share.copy} />
		{#each networks as n (n.name)}
			<a
				href={n.href}
				target="_blank"
				rel="noopener"
				class={cn("inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-[0.8125rem] font-medium text-muted-foreground no-underline transition-colors hover:border-foreground/45", hoverClass(n.tone))}
			>
				<BrandIcon icon={{ path: n.icon }} class="size-4" />
				{n.name}
			</a>
		{/each}
	</div>
{:else if variant === "rings"}
	<div data-slot="share-bar" data-variant={variant} class={cn("flex flex-wrap items-center gap-2", className)}>
		{#each networks as n (n.name)}
			<a
				href={n.href}
				target="_blank"
				rel="noopener"
				aria-label={fill(t.share.on, { name: n.name })}
				title={fill(t.share.on, { name: n.name })}
				class={cn("grid size-9 place-items-center rounded-full border text-foreground! no-underline transition-colors hover:border-foreground/45", hoverClass(n.tone))}
			>
				<BrandIcon icon={{ path: n.icon }} class="size-3.75" />
			</a>
		{/each}
	</div>
{:else}
	<p data-slot="share-bar" data-variant={variant} class={cn("text-[0.9375rem]", className)}>
		Share this page on
		{#each networks as n, i (n.name)}
			{i > 0 ? (i === networks.length - 1 ? ", or " : ", ") : ""}
			<a href={n.href} target="_blank" rel="noopener" class={cn("font-medium text-primary underline underline-offset-3 transition-colors", hoverClass(n.tone))}>{n.name}</a>
		{/each}
		.
	</p>
{/if}
