<script lang="ts">
	import type { ExperienceRailProps } from "@hmziq/brand-core/props";
	import { type } from "@hmziq/brand-core/recipes";
	import { cn } from "$brand/utils.js";

	let { roles, kicker, class: className }: ExperienceRailProps & { class?: string } = $props();
</script>

<div data-slot="experience-rail" class={className}>
	{#if kicker}<p class={type.label}>{kicker}</p>{/if}
	<ol class={cn("relative grid gap-x-8 gap-y-12 overflow-hidden sm:grid-cols-2 xl:grid-cols-3", kicker && "mt-8")}>
		{#each roles as r (r.org)}
			<li class="relative min-w-0 pt-8">
				<span aria-hidden="true" class="absolute top-[7px] -right-8 left-0 h-px bg-border"></span>
				<span aria-hidden="true" class={cn("absolute top-0 left-0 size-[15px] rounded-full border bg-background", r.now ? "border-primary" : "border-foreground/45")}></span>
				<p class="text-title leading-none font-medium text-foreground tabular-nums">{r.year}</p>
				<p class={cn("mt-3 text-sm", r.now ? "text-brand-ink" : "text-muted-foreground")}>{r.dates}</p>
				<p class="mt-2 text-base font-medium text-foreground">{r.org}</p>
				<p class="text-sm text-foreground/80">{r.role}</p>
				<p class="mt-2 text-sm text-foreground/85">{r.line}</p>
			</li>
		{/each}
	</ol>
</div>
