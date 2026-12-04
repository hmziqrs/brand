<script lang="ts">
	import { type } from "@hmziq/brand-core/recipes";
	import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
	import { cn } from "$brand/utils.js";
	import { Button } from "$brand/ui/button/index.js";
	import Tag from "$brand/components/tag.svelte";
	import LineArt from "$brand/components/line-art.svelte";
	import CornerRings from "$brand/components/corner-rings.svelte";
	import Book from "$brand/components/book.svelte";
	import SectionHead from "./section-head.svelte";
	import type { BookStepsProps } from "@hmziq/brand-core/props";

	let { data, class: className }: BookStepsProps & { class?: string } = $props();

	let at = $state(0);
	let turned = $state(false);

	const pick = (i: number) => {
		at = i;
		turned = false;
	};
</script>

<section data-slot="book-steps" class={className}>
	<SectionHead kicker={data.kicker} title={data.title} accent={data.accent} layout="stack" />
	<div class="mt-12 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-6">
		<div class="relative isolate flex min-h-[30rem] flex-col items-center justify-center overflow-hidden rounded-2xl px-6 pt-12 pb-6 ring-1 ring-foreground/10 sm:min-h-[36rem]">
			<CornerRings seed={data.seed} quiet class="-z-10 w-[55%] opacity-70" />
			<div class="my-auto w-[min(62%,17rem)]" data-line-art-host>
				{#each data.steps as s, i (s.n)}
					<div data-book-step={i} class={i !== at ? "hidden" : undefined}>
						<Book title={s.doc.title} eyebrow={data.eyebrow} note={s.meta.join(" · ")} tone={s.doc.tone} bind:turned label="Turn it over">
							{#snippet art()}<span class="relative block aspect-[16/10]"><LineArt kind={s.doc.art} /></span>{/snippet}
							{#snippet back()}
								<span class="block text-[max(0.6rem,4cqw)] leading-none font-medium">{data.eyebrow}</span>
								<span class="mt-[14%] block text-[max(0.95rem,8cqw)] leading-[1.05] font-medium tracking-[-0.03em] text-balance">{data.back.title}</span>
								<span class="mt-[8%] block text-[max(0.7rem,4.6cqw)] leading-snug opacity-90">{data.back.body}</span>
							{/snippet}
						</Book>
					</div>
				{/each}
			</div>
			<div class="flex w-full flex-wrap items-center justify-between gap-3 pt-14">
				{#each data.steps as s, i (s.n)}
					<p data-book-line={i} class={cn(type.small, i !== at && "hidden")}>{s.n} / {s.label} · {s.doc.title}</p>
				{/each}
				<Button variant="outline" size="sm" aria-pressed={turned} onclick={() => (turned = !turned)}><RotateCcw class="lucide" data-icon="inline-start" />{turned ? "Show the cover" : "Turn it over"}</Button>
			</div>
		</div>
		<ol class="grid gap-4">
			{#each data.steps as s, i (s.n)}
				<li class="min-w-0">
					<button
						type="button"
						data-book-pick={i}
						aria-pressed={i === at}
						onclick={() => pick(i)}
						class="group/pick flex h-full w-full flex-col gap-3 rounded-2xl p-6 text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/60 aria-pressed:ring-primary aria-pressed:hover:ring-primary motion-reduce:transition-none sm:p-7"
					>
						<span class={type.kicker}>{s.n} / {s.label}</span>
						<span class="text-[clamp(1.35rem,2vw,1.75rem)] leading-tight font-medium tracking-[-0.025em] text-foreground">{s.title}</span>
						<span class="text-base leading-snug text-foreground/85">{s.body}</span>
						<span class="mt-1 flex flex-wrap items-center gap-2">
							{#each s.meta as m (m)}
								<Tag class="group-aria-pressed/pick:hidden">{m}</Tag>
								<Tag tone="orange" class="hidden group-aria-pressed/pick:inline-flex">{m}</Tag>
							{/each}
							<span class="ml-auto text-sm text-muted-foreground">{s.doc.title}</span>
						</span>
					</button>
				</li>
			{/each}
		</ol>
	</div>
</section>
