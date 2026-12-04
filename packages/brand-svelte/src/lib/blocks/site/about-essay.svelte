<script lang="ts">
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import { cn } from "$brand/utils.js";
	import Container from "./container.svelte";
	import ButtonLink from "./button-link.svelte";
	import SectionHead from "$brand/blocks/sections/section-head.svelte";
	import CommitmentCards from "$brand/blocks/sections/commitment-cards.svelte";
	import MaterialGrid from "$brand/components/material-grid.svelte";
	import Glass from "$brand/components/glass.svelte";
	import PictureCard from "$brand/components/picture-card.svelte";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import ExperienceRail from "$brand/components/experience-rail.svelte";
	import type { AboutEssayData } from "./company-types.js";
	import type { AboutEssayProps } from "@hmziq/brand-core/props";

	let {
		data,
		href = "#",
		class: className,
	}: AboutEssayProps & { data: AboutEssayData; class?: string } = $props();

	const lead = $derived(data.title.slice(0, data.title.indexOf(data.accent)));
	const b = $derived(data.believe);
	const w = $derived(data.who);
	const initials = $derived(data.person.name.split(" ").map((p) => p[0]).join("").slice(0, 2));
</script>

<div data-slot="about-essay" class={cn("pb-24 md:pb-32", className)}>
	<section data-pointer-host class="relative isolate overflow-hidden border-b border-border">
		<MaterialGrid />
		<Container size="wide" class="relative py-24 md:py-32 lg:py-40">
			<h1 class="max-w-[11ch] text-title font-semibold text-foreground [text-shadow:0_2px_40px_var(--background),0_0_14px_var(--background)]">{lead}<span class="text-primary">{data.accent}</span></h1>
			<Glass class="mt-12 max-w-[40rem] rounded-2xl p-6 sm:p-7">
				<p class="text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-pretty text-foreground">{data.lede}</p>
			</Glass>
		</Container>
	</section>

	<Container size="wide" class="mt-24 grid gap-10 md:mt-32 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
		<SectionHead kicker={b.kicker} title={b.title} layout="stack" titleClass="max-w-[13ch]" class="lg:sticky lg:top-[calc(var(--company-top,0px)+2rem)] lg:self-start" />
		<div class="flex min-w-0 flex-col gap-8 text-[clamp(1.25rem,1.9vw,1.625rem)] leading-[1.4] tracking-[-0.01em] text-foreground">
			<p>{b.lead.before}<span class="font-medium text-primary">{b.lead.hit}</span>{b.lead.after}</p>
			{#each b.paragraphs as text (text)}<p>{text}</p>{/each}
		</div>
	</Container>

	<Container size="wide" class="mt-28 md:mt-40">
		<CommitmentCards data={data.commitments} />
	</Container>

	<Container size="wide" class="mt-28 md:mt-40">
		<section data-slot="stack-cards">
			<SectionHead kicker={data.stack.kicker} title={data.stack.title} lede={data.stack.aside} />
			<div class="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
				{#each data.stack.items as d (d.n)}
					<PictureCard {href} art={d.art} tag={`${d.n} / ${d.name}`} title={d.title} dek={d.dek} meta={d.tools.join(" · ")} as="h3" />
				{/each}
			</div>
			<p class="mt-12 max-w-[46rem] text-lg leading-snug text-foreground/85">{data.stack.foot}</p>
		</section>
	</Container>

	<Container size="wide" class="mt-28 md:mt-40">
		<section data-slot="who-section">
			<div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
				<SectionHead kicker={w.kicker} title={w.title} layout="stack" titleClass="max-w-[14ch]" />
				<div class="flex min-w-0 flex-col gap-6">
					<p class="text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-foreground">{w.body}</p>
					<div class="flex flex-wrap gap-3">
						<ButtonLink {href} variant="outline" class="max-w-full max-sm:h-auto max-sm:min-h-9 max-sm:py-2 max-sm:whitespace-normal">{w.links.work}</ButtonLink>
						<ButtonLink href={data.person.cv} variant="outline" class="max-w-full max-sm:h-auto max-sm:min-h-9 max-sm:py-2 max-sm:whitespace-normal" target="_blank" rel="noreferrer">{w.links.cv}<ArrowUpRight class="lucide" data-icon="inline-end" /></ButtonLink>
					</div>
				</div>
			</div>
			<div class="mt-16 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
				<article data-slot="person-card" class="flex flex-col gap-4 rounded-xl p-6 ring-1 ring-foreground/10 lg:self-start">
					<span class="grid size-14 place-items-center rounded-full text-sm font-medium uppercase ring-1 ring-foreground/15">{initials}</span>
					<div class="flex flex-col gap-1">
						<h3 class="font-medium">{data.person.name}</h3>
						<p class="text-sm text-muted-foreground">{data.person.role} · {data.person.years}</p>
					</div>
					<p class="text-sm leading-relaxed text-muted-foreground">{w.bio}</p>
					<div class="mt-auto flex gap-1">
						{#each data.person.links ?? [] as l (l.href)}
							<a href={l.href} aria-label={`${data.person.name} on ${l.label}`} class="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
								<BrandIcon icon={l.icon} class="size-4" />
							</a>
						{/each}
					</div>
				</article>
				<ExperienceRail roles={w.roles} kicker={w.rail.kicker} class="min-w-0 lg:pl-6" />
			</div>
		</section>
	</Container>
</div>
