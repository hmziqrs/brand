<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { type } from '@hmziq/brand-core/recipes';
	import type { LegalPageProps } from '@hmziq/brand-core/props';
	import { inPage } from '@hmziq/brand-core/rich-blocks';
	import { legalIds, legalOther, type LegalDoc } from '@hmziq/brand-core/legal-page';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { siGithub } from 'simple-icons';
	import { cn } from '$brand/utils.js';
	import { scrollSpy } from '@hmziq/brand-core/scroll-spy';
	import Container from '$brand/blocks/site/container.svelte';
	import ButtonLink from '$brand/blocks/site/button-link.svelte';
	import { Button } from '$brand/ui/button/index.js';
	import LineTabs from '$brand/components/line-tabs.svelte';
	import Toc from '$brand/components/toc.svelte';
	import BrandIcon from '$brand/components/brand-icon.svelte';
	import LegalSection from '$brand/blocks/content/legal-section.svelte';
	import RichBlocks from './rich-blocks.svelte';

	const t = brandStrings();

	let { docs, class: className }: LegalPageProps & { class?: string } = $props();

	// svelte-ignore state_referenced_locally
	let value = $state<string>(docs[0].id);
	let current = $state<string>();
	const top = 96;

	const page = $derived(docs.find((d) => d.id === value) ?? docs[0]);

	$effect(() => {
		const list = legalIds(page).map((i) => i.id);
		current = list[0];
		return scrollSpy(list, (id) => (current = id));
	});

	function swap(id: string) {
		value = id;
		const tabs = document.querySelector('[data-slot="legal-page"]');
		if (tabs) window.scrollTo({ top: tabs.getBoundingClientRect().top + window.scrollY - 80, behavior: 'auto' });
	}
</script>

{#snippet doc(p: LegalDoc)}
	<div class="pt-8 md:pt-12">
		<h1 class="text-title font-semibold text-foreground">{p.title[0]}<span class="text-primary">{p.title[1]}</span></h1>
		<p class="mt-8 max-w-[40rem] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-pretty text-foreground">{p.short}</p>
		<p class={cn('mt-6', type.small)}>{t.legal.kind} · {t.legal.updated} <time datetime={p.updated}>{p.updated}</time></p>
	</div>

	<div class="mt-16 grid gap-12 md:mt-20 lg:grid-cols-[13rem_minmax(0,46rem)] xl:grid-cols-[12rem_minmax(0,46rem)_minmax(13rem,1fr)] xl:gap-14">
		<aside aria-label={t.legal.contents} class="sticky top-[calc(var(--pages-top,0px)+2rem)] hidden self-start text-sm lg:block">
			<p class={cn('mb-3', type.label)}>{t.legal.contents}</p>
			<Toc items={legalIds(p)} {current} numbered />
		</aside>

		<article class="flex min-w-0 flex-col gap-10">
			{#each p.sections as s, i (s.id)}
				<LegalSection n={i + 1} title={s.title} prefix={p.id} class="scroll-mt-28 [&>h2]:text-xl md:text-2xl! [&>h2]:font-medium [&>h2]:tracking-[-0.02em] [&>h2]:text-foreground">
					<RichBlocks blocks={s.blocks} class="text-base" />
				</LegalSection>
			{/each}
		</article>

		<aside aria-label={t.legal.questions} class="flex min-w-0 flex-col gap-5 self-start border-t border-border pt-8 lg:col-start-2 xl:sticky xl:top-[calc(var(--pages-top,0px)+2rem)] xl:col-start-auto xl:border-t-0 xl:pt-0">
			<p class={type.label}>{t.legal.questions}</p>
			<p class="text-base leading-snug text-foreground">{p.ask}</p>
			<div class="flex flex-wrap gap-3 xl:flex-col xl:items-start">
				<ButtonLink href={p.close.href} target="_blank" rel="noreferrer"><BrandIcon icon={siGithub} data-icon="inline-start" />{p.close.label}</ButtonLink>
				<Button variant="outline" onclick={() => swap(legalOther(docs, p.id).id)}>{p.other}</Button>
			</div>
			<a href={p.history} target="_blank" rel="noreferrer" class="text-sm text-foreground/75 hover:text-foreground hover:underline">{t.legal.history}<ArrowUpRight class="lucide ml-1 inline size-4 align-[-2px]" /></a>
		</aside>
	</div>
{/snippet}

{#snippet current_doc()}{@render doc(page)}{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div data-slot="legal-page" class={cn('pt-10 pb-24 md:pt-14 md:pb-32', className)} onclick={(e) => inPage(e, top)}>
	<Container size="wide">
		<LineTabs
			label={t.legal.documents}
			bind:value
			tabs={docs.map((d) => ({ value: d.id, label: d.tab, content: current_doc }))}
		/>
	</Container>
</div>
