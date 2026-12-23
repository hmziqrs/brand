<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import Container from "./container.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import SectionHead from "$brand/blocks/sections/section-head.svelte";
	import CommitmentCards from "$brand/blocks/sections/commitment-cards.svelte";
	import ShaderMaterial from "$brand/components/shader-material.svelte";
	import Glass from "$brand/components/glass.svelte";
	import HeroShell from "$brand/blocks/site/hero-shell.svelte";
	import { splitAccent } from "@hmziqrs/brand-core/accent";
	import { brandkit_kit_post_author_on } from "$paraglide/messages/brandkit_kit_post_author_on.js";
	import PictureCard from "$brand/components/picture-card.svelte";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import Timeline from "$brand/components/timeline.svelte";
	import type { AboutEssayData } from "./company-types.js";
	import type { AboutEssayProps } from "@hmziqrs/brand-core/props";

	let {
		data,
		href = "#",
		preset = brandSite().material ?? undefined,
		workHref,
		labels,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & AboutEssayProps & { data: AboutEssayData; class?: string } = $props();

	const parts = $derived(splitAccent(data.title, data.accent));
	const b = $derived(data.believe);
	const w = $derived(data.who);
	const initials = $derived(data.person.name.split(" ").map((p) => p[0]).join("").slice(0, 2));
</script>

{#snippet stageBlock()}
	{#if preset}<ShaderMaterial {preset} rendering="image" controls={false} sizes="100vw" loading="eager" class="absolute inset-0" />{/if}
{/snippet}
{#snippet words()}
	<h1 class="text-title font-semibold text-foreground">{parts.lead}{#if parts.hit}<span class="text-brand-display">{parts.hit}</span>{/if}{parts.tail}</h1>
	{#if data.lede}<p class="text-lg text-pretty text-foreground">{data.lede}</p>{/if}
{/snippet}
{#snippet headingBlock()}
	{#if preset}<Glass class="flex flex-col gap-6 p-6 sm:p-8">{@render words()}</Glass>{:else}{@render words()}{/if}
{/snippet}

<div {...rest} data-slot="about-essay" class={cn("pb-24 md:pb-32", className)}>
	<HeroShell class="border-b border-border py-24 md:py-32 lg:py-32" scrim={false} stage={stageBlock} heading={headingBlock} />

	<Container size="wide" class="mt-24 flex flex-col gap-12 md:mt-32">
		<SectionHead title={b.title} />
		<div class="flex max-w-[46rem] min-w-0 flex-col gap-6 text-xl text-foreground">
			<p>{b.lead.before}<span class="font-medium text-brand-ink">{b.lead.hit}</span>{b.lead.after}</p>
			{#each b.paragraphs as text, pi (pi)}<p>{text}</p>{/each}
		</div>
	</Container>

	<CommitmentCards data={data.commitments} class="mt-32" />

	<Container size="wide" class="mt-32">
		<section data-slot="stack-cards">
			<SectionHead title={data.stack.title} lede={data.stack.aside} />
			<div class={cn("mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2", data.stack.items.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
				{#each data.stack.items as d, di (di)}
					<PictureCard href={d.href ?? href} art={d.art} tag={`${d.n} / ${d.name}`} title={d.title} dek={d.dek} meta={d.tools.join(" · ")} as="h3" />
				{/each}
			</div>
			<p class="mt-12 max-w-[46rem] text-lg text-foreground/85">{data.stack.foot}</p>
		</section>
	</Container>

	<Container size="wide" class="mt-32">
		<section data-slot="who-section">
			<div class="flex flex-col gap-6">
				<SectionHead title={w.title} />
				<div class="flex max-w-[46rem] min-w-0 flex-col gap-6">
					<p class="text-lg text-foreground">{w.body}</p>
					<div class="flex flex-wrap gap-3">
						<Button href={workHref ?? href} variant="outline" class="max-w-full max-sm:h-auto max-sm:min-h-9 max-sm:py-2 max-sm:whitespace-normal">{w.links.work}</Button>
						<Button href={data.person.cv} variant="outline" class="max-w-full max-sm:h-auto max-sm:min-h-9 max-sm:py-2 max-sm:whitespace-normal" target="_blank" rel="noreferrer">{w.links.cv}<ArrowUpRight class="lucide" data-icon="inline-end" /></Button>
					</div>
				</div>
			</div>
			<div class="mt-12 flex flex-col gap-12">
				<article data-slot="person-card" class="flex flex-col gap-4 rounded-card max-w-[30rem] p-6 ring-1 ring-foreground/10">
					<span class="grid size-14 place-items-center rounded-full text-sm font-medium uppercase ring-1 ring-foreground/15">{initials}</span>
					<div class="flex flex-col gap-1">
						<h3 class="font-medium">{data.person.name}</h3>
						<p class="text-sm text-muted-foreground">{data.person.role} · {data.person.years}</p>
					</div>
					<p class="text-sm text-muted-foreground">{w.bio}</p>
					<div class="flex gap-1">
						{#each data.person.links ?? [] as l, i (i)}
							<a href={l.href} aria-label={labels?.authorOn?.(data.person.name, l.label) ?? brandkit_kit_post_author_on({ name: data.person.name, platform: l.label })} class="grid size-8 place-items-center rounded-control text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
								<BrandIcon icon={l.icon} class="size-4" />
							</a>
						{/each}
					</div>
				</article>
				<div class="min-w-0">
					<Timeline
						items={w.roles}
						variant="axis"
						current={(role) => Boolean(role.now)}
						class="grid gap-x-8 gap-y-12 overflow-hidden sm:grid-cols-2 xl:grid-cols-3"
					>
						{#snippet item(r)}
			<p class="text-title leading-none font-medium text-foreground tabular-nums">{r.year}</p>
			<p class={r.now ? "mt-3 text-sm text-brand-ink" : "mt-3 text-sm text-muted-foreground"}>{r.dates}</p>
			<p class="mt-2 text-base font-medium text-foreground">{r.org}</p>
			<p class="text-sm text-foreground/80">{r.role}</p>
			<p class="mt-2 text-sm text-foreground/85">{r.line}</p>
		{/snippet}
					</Timeline>
				</div>
			</div>
		</section>
	</Container>
</div>
