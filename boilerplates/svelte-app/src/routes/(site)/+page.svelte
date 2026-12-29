<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { siGithub } from '@hmziqrs/brand-core/brand-icons';
	import { Button } from '$brand/ui/button/index.js';
	import Section from '$brand/blocks/site/section.svelte';
	import HeroShell from '$brand/blocks/site/hero-shell.svelte';
	import AccentTitle from '$brand/blocks/sections/accent-title.svelte';
	import CatalogSection from '$brand/blocks/sections/catalog-section.svelte';
	import StepsSection from '$brand/blocks/sections/steps-section.svelte';
	import CodeLines from '$brand/components/code-lines.svelte';
	import CopyRow from '$brand/components/copy-row.svelte';
	import ProductWindow from '$brand/components/product-window.svelte';
	import StatTile from '$brand/components/stat-tile.svelte';
	import BrandIcon from '$brand/components/brand-icon.svelte';
	import StepDemo from '#lib/step-demo.svelte';
	import { landing } from '#lib/example.js';
	import { siteGo } from '#lib/site-chrome.js';
	import site from '#lib/site.js';
	import siteSource from '#lib/site.ts?raw';

	let { data } = $props();

	const go = $derived(siteGo(data.docSlugs));

	const onMaterial = Boolean(site.material);
	const siteCode = siteSource.split('\n').slice(0, 10).join('\n');

	let picked = $state(landing.catalog.picked);
</script>

<HeroShell align="center" class="py-16 lg:pt-24">
	{#snippet heading()}<AccentTitle title={landing.hero.title} accent={landing.hero.accent} class="max-w-[18ch] text-display font-semibold" />{/snippet}
	{#snippet actions()}
		<div class="flex flex-wrap justify-center gap-3">
			<Button href={go('/docs/installation')} size="lg">{landing.hero.primary}<ArrowRight class="lucide" data-icon="inline-end" /></Button>
			<Button href="https://github.com" size="lg" variant="outline"><BrandIcon icon={siGithub} data-icon="inline-start" />{landing.hero.github}</Button>
		</div>
	{/snippet}
	{#snippet note()}{#if site.footer.command}<CopyRow value={site.footer.command} kind="command" size="control" width="wide" copy="icon" class="max-w-[30rem] text-start" />{/if}{/snippet}
	{#snippet aside()}
		<ProductWindow panel={onMaterial} title="src/lib/site.ts" class={onMaterial ? 'p-4 sm:p-12' : undefined}>
			<CodeLines code={siteCode} lang="typescript" />
		</ProductWindow>
	{/snippet}
</HeroShell>

<CatalogSection
	title={landing.catalog.title}
	accent={landing.catalog.accent}
	tags={landing.catalog.tags}
	items={landing.catalog.items}
	bind:picked
>
	<div class="grid grid-cols-2 gap-3 lg:grid-cols-3">
		{#each landing.stats as s, i (s.label)}
			<StatTile {...s} class={i === 0 ? 'col-span-2 lg:col-span-1' : ''} />
		{/each}
	</div>
</CatalogSection>

<StepsSection title={landing.steps.title} steps={landing.steps.items}>
	{#snippet actions()}<Button href={go('/docs/quick-start')} size="lg">{landing.steps.cta}<ArrowRight class="lucide" data-icon="inline-end" /></Button>{/snippet}
	{#snippet demo(i)}<StepDemo {i} />{/snippet}
</StepsSection>

<Section title={landing.closing.title} layout="center" class="pb-24 sm:pb-32 [&>div]:gap-8">
	<div class="flex flex-wrap justify-center gap-3">
		<Button href={go('/docs/installation')} size="lg">{landing.closing.docs}</Button>
		<Button href={go('/contact')} size="lg" variant="outline">{landing.closing.contact}</Button>
	</div>
</Section>
