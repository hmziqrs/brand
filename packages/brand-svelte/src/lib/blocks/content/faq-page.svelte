<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { FaqPageProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_faq_search } from "$paraglide/messages/brandkit_kit_faq_search.js";
	import { brandkit_kit_faq_topics } from "$paraglide/messages/brandkit_kit_faq_topics.js";
	import { brandkit_kit_faq_reviewed } from "$paraglide/messages/brandkit_kit_faq_reviewed.js";
	import { brandkit_kit_faq_empty } from "$paraglide/messages/brandkit_kit_faq_empty.js";
	import { brandkit_kit_faq_empty_end } from "$paraglide/messages/brandkit_kit_faq_empty_end.js";
	import { brandkit_kit_faq_summary } from "$paraglide/messages/brandkit_kit_faq_summary.js";
	import { brandkit_kit_faq_count } from "$paraglide/messages/brandkit_kit_faq_count.js";
	import { brandkit_kit_faq_topic_count } from "$paraglide/messages/brandkit_kit_faq_topic_count.js";
	import { brandkit_kit_faq_shown_of } from "$paraglide/messages/brandkit_kit_faq_shown_of.js";
	import { type } from "@hmziqrs/brand-core/recipes";
	import { inPage } from '@hmziqrs/brand-core/rich-blocks';
	import { faqMatches, faqNeedle, faqNumber, faqTopics } from '@hmziqrs/brand-core/faq-search';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { siGithub } from "@hmziqrs/brand-core/brand-icons";
	import { cn, delegateClicks } from '$brand/brand-utils.js';
	import { brandSite } from '$brand/site.js';
	import Section from '$brand/blocks/site/section.svelte';
	import { Button } from '$brand/ui/button/index.js';
	import SearchBox from '$brand/blocks/site/search-box.svelte';
	import EmptyState from '$brand/blocks/site/empty-state.svelte';
	import Questions from '$brand/components/questions.svelte';
	import Question from '$brand/components/question.svelte';
	import CtaPanel from '$brand/blocks/content/cta-panel.svelte';
	import Rail from '$brand/components/rail.svelte';
	import BrandIcon from '$brand/components/brand-icon.svelte';
	import RichText from './rich-text.svelte';
	import RichBlocks from './rich-blocks.svelte';
	import ReadingShell from '$brand/blocks/content/reading-shell.svelte';

	let { data, labels, class: className, ...rest }: Omit<HTMLAttributes<HTMLElement>, "class"> & FaqPageProps & { class?: string } = $props();

	let query = $state('');
	const site = brandSite();
	const top = 96;

	const intro = $derived(data.intro);
	const primary = $derived(intro.close.primary);
	const primaryExternal = $derived(primary ? site.isExternal(primary.href) : false);
	const github = $derived(/(^|\.)github\.com\//i.test((primary?.href ?? '').replace(/^https?:\/\//, '')));
	const entries = $derived(data.entries);
	const needle = $derived(faqNeedle(query));
	const shown = $derived(faqMatches(entries, query));
	const topics = $derived(faqTopics(shown));
	const searchLabel = $derived(labels?.search ?? brandkit_kit_faq_search());
	const topicsLabel = $derived(labels?.topics ?? brandkit_kit_faq_topics());
	const reviewedLabel = $derived(labels?.reviewed ?? brandkit_kit_faq_reviewed());
	const emptyLabel = $derived(labels?.empty ?? brandkit_kit_faq_empty());
	const emptyEndLabel = $derived(labels?.emptyEnd ?? brandkit_kit_faq_empty_end());
	const topicTotal = $derived(new Set(entries.map((e) => e.topic)).size);
	const summary = $derived(labels?.summary ?? brandkit_kit_faq_summary({ questions: brandkit_kit_faq_count({ count: entries.length }), topics: brandkit_kit_faq_topic_count({ count: topicTotal }) }));
	const shownOf = (value: string) => (labels?.shownOf ? labels.shownOf(value) : brandkit_kit_faq_shown_of({ shown: value, total: entries.length }));
</script>

<div {...rest} data-slot="faq-page" class={cn('flex flex-col gap-16 pt-16 pb-24 md:gap-24 md:pt-24 md:pb-32', className)} {@attach delegateClicks((e) => inPage(e, top))}>
	<Section>
		<div class="flex flex-col gap-6">
			<h1 class={cn("max-w-[14ch]", type.title)}>{intro.title[0]}<span class="text-brand-display">{intro.title[1]}</span></h1>
			<div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
				{#if intro.lede}<p class={cn(type.lede, "max-w-[38rem]")}><RichText text={intro.lede} /></p>{/if}
				<div class="flex w-full max-w-[26rem] flex-col gap-2">
					<SearchBox label={searchLabel} value={query} onChange={(v) => (query = v)} class="h-11" />
					<p data-faq-count class={type.small} aria-live="polite" data-faq-of={shownOf("{shown}")} data-faq-all={summary}>{needle ? shownOf(String(shown.length)) : summary}</p>
				</div>
			</div>
			<p class={type.small}>{reviewedLabel} <time datetime={intro.reviewed}>{intro.reviewed}</time></p>
		</div>
	</Section>

	<Section>
		<ReadingShell railAt="lg" measure={false} class="pt-0 pb-0 xl:gap-16" style="--docs-top: calc(var(--nav-h,0px) + 2rem)">
			{#snippet start()}
				<nav aria-label={topicsLabel} class="text-sm">
					<p class={cn("mb-3", type.label)}>{topicsLabel}</p>
					<Rail items={topics.map((t) => ({ id: t.id, label: t.topic }))} driver="scrollspy" data-slot="faq-topics" />
				</nav>
			{/snippet}
			<div class="flex min-w-0 flex-col gap-16">
				{#each topics as g (g.id)}
					<section id={g.id} aria-labelledby={`${g.id}-h`} class="scroll-mt-[calc(var(--nav-h,0px)+2rem)]">
						<h2 id={`${g.id}-h`} class={cn("flex items-baseline gap-3 border-b border-border pb-3", type.item)}>{g.topic}<span class="text-muted-foreground tabular-nums">{g.items.length}</span></h2>
						<Questions class="max-w-none">
							{#each g.items as e (e.id)}
								<Question id={e.id} number={faqNumber(entries, e.id)} open={!!needle || e.id === entries[0].id} class="scroll-mt-[calc(var(--nav-h,0px)+2rem)] [&>div]:max-w-[46rem] max-sm:[&>div]:pe-0 max-sm:[&>div]:ps-0">
									{#snippet question()}<span class="text-lg text-foreground">{e.q}</span>{/snippet}
									<RichBlocks blocks={e.blocks} class="pt-1" />
								</Question>
							{/each}
						</Questions>
					</section>
				{/each}
				<div data-faq-empty hidden={shown.length > 0}>
					<EmptyState size="inline">
{#snippet title()}{emptyLabel} “<span data-faq-query>{query.trim()}</span>”. {emptyEndLabel}{/snippet}
</EmptyState>
				</div>

				<CtaPanel title={intro.close.title} line={intro.close.line}>
					{#snippet actions()}
						{#if primary}<Button href={primary.href} size="lg" class="px-6" target={primaryExternal ? '_blank' : undefined} rel={primaryExternal ? 'noopener noreferrer' : undefined}>{#if github}<BrandIcon icon={siGithub} data-icon="inline-start" />{/if}{primary.label}<ArrowUpRight class="lucide" data-icon="inline-end" /></Button>{/if}
						{#if intro.close.secondary}<Button href={intro.close.secondary.href} size="lg" variant="outline" class="px-6">{intro.close.secondary.label}</Button>{/if}
					{/snippet}
				</CtaPanel>
			</div>
		</ReadingShell>
	</Section>
</div>
