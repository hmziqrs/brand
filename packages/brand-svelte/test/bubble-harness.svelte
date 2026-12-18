<script lang="ts">
	import Check from "@lucide/svelte/icons/check";
	import Info from "@lucide/svelte/icons/info";
	import ThumbsUp from "@lucide/svelte/icons/thumbs-up";
	import { Bubble, BubbleContent, BubbleReactions } from "$brand/ui/bubble/index.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "$brand/ui/collapsible/index.js";

	let { scene }: { scene: "button" | "collapsible" | "reactions" } = $props();
</script>

<div class="w-full min-w-sm max-w-md">
	{#if scene === "button"}
		<Bubble variant="muted">
			<BubbleContent>
				{#snippet render({ props })}
					<button type="button" {...props}>I need help with my subscription</button>
				{/snippet}
			</BubbleContent>
		</Bubble>
	{:else if scene === "collapsible"}
		<Collapsible class="flex flex-col gap-2">
			<Bubble variant="secondary">
				<BubbleContent>The short summary is visible first.</BubbleContent>
			</Bubble>
			<CollapsibleContent>
				<Bubble variant="secondary">
					<BubbleContent>The hidden implementation detail is now visible.</BubbleContent>
				</Bubble>
			</CollapsibleContent>
			<CollapsibleTrigger class="w-fit text-sm underline underline-offset-4 hover:text-primary">
				Show more
			</CollapsibleTrigger>
		</Collapsible>
	{:else}
		<Bubble variant="secondary" class="mb-4">
			<BubbleContent>Can I run the formatter?</BubbleContent>
			<BubbleReactions>
				<Button aria-label="Approve" size="icon-xs" variant="secondary">
					<Check class="lucide" aria-hidden="true" />
				</Button>
				<Button aria-label="Thumbs up" size="icon-xs" variant="secondary">
					<ThumbsUp class="lucide" aria-hidden="true" />
				</Button>
				<Button aria-label="More information" size="icon-xs" variant="secondary">
					<Info class="lucide" aria-hidden="true" />
				</Button>
			</BubbleReactions>
		</Bubble>
	{/if}
</div>
