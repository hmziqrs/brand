<script lang="ts">
	import { type } from '@hmziqrs/brand-core/recipes';
	import type { NotFoundPageProps } from '@hmziqrs/brand-core/props';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { cn } from '$brand/utils.js';
	import { brandSite, brandStrings } from '$brand/site.js';
	import Section from '$brand/blocks/site/section.svelte';
	import PageIntro from '$brand/blocks/site/page-intro.svelte';
	import ButtonLink from '$brand/blocks/site/button-link.svelte';
	import DotName from '$brand/components/dot-name.svelte';
	import Rings from '$brand/components/rings.svelte';
	import PictureCard from '$brand/components/picture-card.svelte';
	import InlineCode from '$brand/components/inline-code.svelte';

	let { data, art = 'dots', seed = brandSite().id, class: className }: NotFoundPageProps & { class?: string } = $props();

	const pages = $derived(data.next?.pages ?? []);
	const rings = $derived(art === 'rings');
	const status = $derived(data.status ?? '404');
	const actions = $derived(Boolean(data.home || data.docs));
	const next = $derived(data.next && (data.next.title || pages.length) ? data.next : undefined);
</script>

<div data-slot="not-found-page" class={cn('flex flex-col gap-16 md:gap-24', className)}>
	<Section data-pointer-host class="relative">
		<div class={cn('grid items-center gap-x-16 gap-y-12 md:min-h-[min(60svh,620px)]', art && 'lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]')}>
			<PageIntro title={data.title} lede={data.lede}>
				{#if actions}
					<div class="flex flex-wrap gap-3 pt-2">
						{#if data.home}<ButtonLink href={data.home.href} size="lg"><ArrowLeft class="lucide" data-icon="inline-start" />{data.home.label}</ButtonLink>{/if}
						{#if data.docs}<ButtonLink href={data.docs.href} size="lg" variant={data.home ? 'outline' : undefined}>{data.docs.label}</ButtonLink>{/if}
					</div>
				{/if}
				{#if (!art || rings) && data.hint}<p class={type.small}>{data.hint}</p>{/if}
			</PageIntro>
			{#if art}
				<div data-slot="not-found-art" class={cn('min-w-0', rings && 'hidden lg:block')}>
					{#if rings}
						<Rings {seed} class="mx-auto w-[min(100%,520px)]" />
					{:else}
						<DotName word={status} label={`${status}, ${data.title}`} class="mx-auto w-[min(100%,620px)] cursor-crosshair" />
					{/if}
					{#if !rings && data.hint}<p class={cn('relative -mt-[10%] text-center', type.small)}>{data.hint}</p>{/if}
				</div>
			{/if}
		</div>
	</Section>

	{#if next}
		<Section title={next.title ?? brandStrings().notFound.next} rule>
			{#snippet aside()}
				{#if next.command || next.line}
					<p class={cn(type.lede, 'max-w-[34rem]')}>{#if next.command}<InlineCode>{next.command}</InlineCode>{/if} {next.line ?? ''}</p>
				{/if}
			{/snippet}
			{#if pages.length > 0}
				<ul class="grid gap-4 md:grid-cols-2">
					{#each pages as p (p.title)}
						<li class="flex min-w-0"><PictureCard title={p.title} dek={p.dek} meta={p.meta} href={p.href} as="h3" class="w-full" /></li>
					{/each}
				</ul>
			{/if}
		</Section>
	{/if}
</div>
