<script lang="ts">
	import type { NotFoundPageData } from '@hmziq/brand-core/not-found-page';
	import { type } from '@hmziq/brand-core/recipes';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { cn } from '$brand/utils.js';
	import Container from '$brand/blocks/site/container.svelte';
	import ButtonLink from '$brand/blocks/site/button-link.svelte';
	import DotName from '$brand/components/dot-name.svelte';
	import PictureCard from '$brand/components/picture-card.svelte';
	import InlineCode from '$brand/components/inline-code.svelte';

	/** Only the title and lede are required: the buttons, the art, the hint and the next pages each show when given. */
	type Data = Pick<NotFoundPageData, 'title' | 'lede'> & Partial<Omit<NotFoundPageData, 'title' | 'lede'>>;

	let { data, class: className }: { data: Data; class?: string } = $props();

	const pages = $derived(data.next?.pages ?? []);
	const art = $derived(!!data.status);
</script>

<div data-slot="not-found-page" class={cn('pb-24 md:pb-32', className)}>
	<section data-pointer-host aria-labelledby="nf-title" class="relative">
		<Container size="wide" class={cn('grid min-h-[min(74svh,720px)] items-center gap-x-16 gap-y-12 pt-16 pb-12 md:pt-20', art && 'lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]')}>
			<div class="min-w-0">
				<h1 id="nf-title" class="text-title font-semibold text-balance text-foreground">{data.title}</h1>
				<p class="mt-8 max-w-[32rem] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-pretty text-foreground">{data.lede}</p>
				{#if data.home || data.docs}
					<div class="mt-10 flex flex-wrap gap-3">
						{#if data.home}<ButtonLink href={data.home.href} size="lg" class="px-5"><ArrowLeft class="lucide" data-icon="inline-start" />{data.home.label}</ButtonLink>{/if}
						{#if data.docs}<ButtonLink href={data.docs.href} size="lg" variant="outline" class="px-5">{data.docs.label}</ButtonLink>{/if}
					</div>
				{/if}
			</div>
			{#if data.status}
				<div class="min-w-0">
					<DotName word={data.status} label={`${data.status}, ${data.title}`} class="mx-auto w-[min(100%,620px)] cursor-crosshair" />
					{#if data.hint}<p class={cn('relative -mt-[10%] text-center', type.small)}>{data.hint}</p>{/if}
				</div>
			{:else if data.hint}
				<p class={type.small}>{data.hint}</p>
			{/if}
		</Container>
	</section>

	{#if data.next && (data.next.title || pages.length)}
		<Container size="wide" class="mt-10 md:mt-16">
			<div class="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-t border-border pt-10">
				{#if data.next.title}<h2 class="text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] font-medium tracking-[-0.035em] text-foreground">{data.next.title}</h2>{/if}
				{#if data.next.command || data.next.line}
					<p class="max-w-[34rem] text-lg leading-snug text-foreground/85">{#if data.next.command}<InlineCode>{data.next.command}</InlineCode>{/if} {data.next.line ?? ''}</p>
				{/if}
			</div>
			{#if pages.length}
				<ul class="mt-10 grid gap-4 md:grid-cols-2">
					{#each pages as p (p.title)}
						<li class="flex min-w-0"><PictureCard title={p.title} dek={p.dek} meta={p.meta} href={p.href} as="h3" class="w-full" /></li>
					{/each}
				</ul>
			{/if}
		</Container>
	{/if}
</div>
