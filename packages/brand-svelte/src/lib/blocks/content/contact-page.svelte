<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/brand-utils.js";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import { contactPageClasses } from "@hmziqrs/brand-core/contact-page";
	import type { ContactPageProps } from "@hmziqrs/brand-core/props";
	import * as recipes from "@hmziqrs/brand-core/recipes";
	import { platformOf } from "@hmziqrs/brand-core/social";
	import SitePage from "$brand/blocks/site/site-page.svelte";
	import Prose from "$brand/blocks/site/prose.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import ChannelCard from "$brand/components/channel-card.svelte";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import { brandkit_kit_contact_elsewhere } from "$paraglide/messages/brandkit_kit_contact_elsewhere.js";

	let {
		data,
		after,
		labels,
		class: className,
		...rest
	}: ContactPageProps &
		Omit<HTMLAttributes<HTMLElement>, keyof ContactPageProps | "class" | "title"> & {
			class?: string;
			after?: Snippet;
		} = $props();

	const c = contactPageClasses;
	const elsewhere = $derived(labels?.elsewhere ?? brandkit_kit_contact_elsewhere());
	const channelPlatform = (name: string, platform?: (typeof data.channels)[number]["platform"]) =>
		platform ?? platformOf(name) ?? "link";
</script>

<SitePage title={data.title} accent={data.accent} class={cn("pt-16 pb-24 md:pt-24 md:pb-32", className)} {after} {...rest}>
	<div data-slot="contact-page" class={c.body}>
		{#if data.paragraphs.length > 0}
			<Prose size="page">
				{#each data.paragraphs as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
			</Prose>
		{/if}

		{#if data.channels.length > 0}
			<ul class={c.grid}>
				{#each data.channels as channel, i (i)}
					<li class="flex min-w-0">
						<ChannelCard
							href={channel.href}
							label={channel.name}
							value={channel.value}
							external={channel.external}
							primary={channel.primary}
							copy={Boolean(channel.copyText)}
							copyText={channel.copyText}
							openLabel={channel.openLabel}
							copyLabel={channel.copyLabel}
							{labels}
							class="w-full"
						>
							{#snippet icon()}
								<BrandIcon platform={channelPlatform(channel.name, channel.platform)} />
							{/snippet}
						</ChannelCard>
					</li>
				{/each}
			</ul>
		{/if}

		{#if data.elsewhere && data.elsewhere.length > 0}
			<section aria-labelledby="contact-elsewhere" class={c.elsewhere}>
				<h2 id="contact-elsewhere" class={recipes.type.label}>
					{data.elsewhereHeading ?? elsewhere}
				</h2>
				<div class={c.elsewhereList}>
					{#each data.elsewhere as item, i (i)}
						<Button href={item.href} variant="outline" size="sm" target="_blank" rel="noopener noreferrer">
							{#if item.platform}<BrandIcon platform={item.platform} />{/if}
							{item.label}
							{#if !item.platform}<ArrowUpRight class="size-4" aria-hidden="true" />{/if}
						</Button>
					{/each}
				</div>
			</section>
		{/if}
	</div>
</SitePage>
