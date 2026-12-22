<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { siGithub } from 'simple-icons';
	import { Button } from '$brand/ui/button/index.js';
	import Section from '$brand/blocks/site/section.svelte';
	import ProductHero from '$brand/blocks/sections/product-hero.svelte';
	import CatalogSection from '$brand/blocks/sections/catalog-section.svelte';
	import StepsSection from '$brand/blocks/sections/steps-section.svelte';
	import ShaderMaterial from '$brand/components/shader-material.svelte';
	import StatTile from '$brand/components/stat-tile.svelte';
	import BrandIcon from '$brand/components/brand-icon.svelte';
	import TerminalWindow from '$brand/components/terminal-window.svelte';
	import TerminalBody from '$brand/components/terminal-body.svelte';
	import TerminalLine from '$brand/components/terminal-line.svelte';
	import StepDemo from '#lib/step-demo.svelte';
	import { landing } from '#lib/example.js';
	import { siteGo } from '#lib/site-chrome.js';
	import site from '#lib/site.js';

	let { data } = $props();

	const go = $derived(siteGo(data.docSlugs));

	let picked = $state(landing.catalog.picked);
</script>

<ProductHero layout="centered" title={landing.hero.title} accent={landing.hero.accent} install={site.footer.command}>
	{#snippet actions()}
		<Button href={go('/docs/installation')} size="lg">{landing.hero.primary}<ArrowRight class="lucide" data-icon="inline-end" /></Button>
		<Button href="https://github.com" size="lg" variant="outline"><BrandIcon icon={siGithub} data-icon="inline-start" />{landing.hero.github}</Button>
	{/snippet}
	{#snippet stage()}<ShaderMaterial wash />{/snippet}
	{#snippet visual()}
		<TerminalWindow title={landing.terminalTitle}>
			<TerminalBody>
				{#each landing.terminal as line, i (i)}<TerminalLine {line} />{/each}
			</TerminalBody>
		</TerminalWindow>
	{/snippet}
</ProductHero>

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
