<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { type } from "@hmziq/brand-core/recipes";
	import List from "@lucide/svelte/icons/list";
	import { cn } from "$brand/utils.js";
	import Toc from "$brand/components/toc.svelte";
	import { scrollSpy } from "@hmziq/brand-core/scroll-spy";

	const t = brandStrings();

	let {
		items,
		variant = "inline",
		/** The list's name, for the box heading and screen readers. */
		label = t.post.contents,
		class: className,
	}: { items: { id: string; label: string }[]; variant?: "inline" | "float" | "left" | "right" | "rail"; label?: string; class?: string } = $props();

	let current = $state<string>();
	let open = $state(false);

	$effect(() => scrollSpy(items.map((i) => i.id), (id) => (current = id)));

	const pill = $derived(items.find((i) => i.id === current)?.label ?? items[0]?.label);
</script>

<svelte:window
	onkeydown={(e) => (e.key === "Escape" ? (open = false) : undefined)}
	onhashchange={() => (open = false)}
/>

{#if variant === "inline"}
	<nav data-slot="post-contents" data-variant={variant} aria-label={label} class={cn("rounded-xl border px-5 py-4.5 text-[0.9375rem]", className)}>
		<h2 class="mt-0! mb-2.5 text-xs! font-medium text-muted-foreground">{label}</h2>
		<Toc items={items} {current} class="sm:grid sm:grid-cols-2 sm:gap-x-6" />
	</nav>
{:else if variant === "float"}
	<nav data-slot="post-contents" data-variant={variant} aria-label={label} class={className}>
		<div class="fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2">
			<div class="max-h-[60vh] w-72 overflow-y-auto rounded-xl border bg-background px-4 py-3 text-[0.8125rem] shadow-xl" hidden={!open}>
				<h2 class="mb-2 text-xs font-medium text-muted-foreground">{label}</h2>
				<Toc items={items} {current} />
			</div>
			<button
				type="button"
				aria-expanded={open}
				onclick={() => (open = !open)}
				class="inline-flex h-9 max-w-full items-center gap-2 rounded-full border bg-background pr-3.5 pl-4 text-[0.8125rem] font-medium shadow-xl outline-none transition-colors hover:border-foreground/45 focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<List class="lucide size-3.5 shrink-0" />
				<span class="min-w-0 truncate">{pill}</span>
			</button>
		</div>
	</nav>
{:else if variant === "rail"}
	<nav data-slot="post-contents" data-variant={variant} aria-label={label} class={cn("text-[0.9375rem]", className)}>
		<p class={cn("mb-3", type.label)}>{label}</p>
		<ul class="flex flex-col">
			{#each items as item (item.id)}
				<li>
					<a
						href={`#${item.id}`}
						aria-current={current === item.id ? "location" : undefined}
						class="flex items-baseline gap-3 border-l border-border py-1.5 pl-3.5 text-foreground/75 transition-colors outline-none hover:text-foreground focus-visible:text-foreground aria-[current=location]:border-primary aria-[current=location]:text-foreground motion-reduce:transition-none"
					>
						<span>{item.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{:else}
	<aside
		data-slot="post-contents"
		data-variant={variant}
		aria-label={label}
		class={cn("sticky top-4 hidden self-start text-[0.8125rem] xl:block", variant === "left" ? "border-l pl-4.5" : "border-r pr-4.5", className)}
	>
		<h2 class="mb-2 text-xs font-medium text-muted-foreground">{label}</h2>
		<Toc items={items} {current} />
	</aside>
{/if}
