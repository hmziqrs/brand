<script lang="ts" module>
	import type { PersonLink } from "@hmziq/brand-core/data";
	export type { PersonLink };
</script>

<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { Avatar as AvatarPrimitive } from "bits-ui";
	import BrandIcon from "./brand-icon.svelte";

	import type { PersonCardProps } from "@hmziq/brand-core/props";

	let { name, role, bio, src, links = [], variant = "card", class: className }: PersonCardProps & { class?: string } = $props();

	const initials = $derived(name.split(" ").map((w) => w[0]).join("").slice(0, 2));
</script>

{#snippet avatar(size: "sm" | "lg")}
	<AvatarPrimitive.Root>
		{#snippet child({ props })}
			<span {...props} data-slot="avatar" class={size === "lg" ? "relative inline-flex size-14 overflow-hidden rounded-full border-2 border-border bg-muted text-base text-foreground" : "relative inline-flex h-8 w-8 overflow-hidden rounded-full border-2 border-border bg-muted text-xs text-foreground"}>
				{#if src}<AvatarPrimitive.Image data-slot="avatar-image" class="relative z-1 h-full w-full object-cover" {src} alt={name} />{/if}
				<AvatarPrimitive.Fallback data-slot="avatar-fallback" class="absolute inset-0.5 flex items-center justify-center rounded-full bg-transparent font-medium ring-1 ring-foreground/15">{initials}</AvatarPrimitive.Fallback>
			</span>
		{/snippet}
	</AvatarPrimitive.Root>
{/snippet}

{#snippet socials()}
	{#if links.length}
		<div class="flex gap-1">
			{#each links as l (l.label)}<a href={l.href} aria-label={`${name} on ${l.label}`} class="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"><BrandIcon icon={l.icon} class="size-4" /></a>{/each}
		</div>
	{/if}
{/snippet}

{#if variant === "card"}
	<article data-slot="person-card" class={cn("flex flex-col gap-4 rounded-xl p-6 ring-1 ring-foreground/10", className)}>
		{@render avatar("lg")}
		<div class="flex flex-col gap-1"><h3 class="font-medium">{name}</h3><p class="text-sm text-muted-foreground">{role}</p></div>
		{#if bio}<p class="text-sm leading-relaxed text-muted-foreground">{bio}</p>{/if}
		<div class="mt-auto">{@render socials()}</div>
	</article>
{:else}
	<div data-slot="person-card" class={cn("flex items-center gap-3", className)}>
		{@render avatar("sm")}
		<div class="flex min-w-0 flex-1 flex-col"><span class="truncate text-sm font-medium">{name}</span><span class="truncate text-sm text-muted-foreground">{role}</span></div>
		{@render socials()}
	</div>
{/if}
