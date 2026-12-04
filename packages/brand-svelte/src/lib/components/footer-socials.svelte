<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { siGithub, siRss, siX, siYoutube } from "simple-icons";
	import Mail from "@lucide/svelte/icons/mail";
	import { cn } from "$brand/utils.js";
	import { shareIcons } from "$brand/blocks/content/share-icons.js";
	import BrandIcon from "./brand-icon.svelte";
	import type { FooterSocialsProps } from "@hmziq/brand-core/props";

	let { links = [], class: className }: FooterSocialsProps & { class?: string } = $props();

	const logos: Record<string, { path: string }> = {
		GitHub: siGithub,
		X: siX,
		YouTube: siYoutube,
		RSS: siRss,
		LinkedIn: { path: shareIcons.linkedin },
	};
</script>

<ul data-slot="footer-socials" aria-label={brandStrings().footer.socials} class={cn("-mx-2 flex flex-wrap items-center gap-1", className)}>
	{#each links as l (l.label)}
		<li>
			<a
				href={l.href}
				aria-label={l.label}
				title={l.label}
				class="grid size-9 place-items-center rounded-md text-foreground transition-colors outline-none hover:bg-foreground/6 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
			>
				{#if logos[l.label]}
					<BrandIcon icon={logos[l.label]} class={l.label === "X" ? "size-4" : "size-4"} />
				{:else}
					<Mail class="lucide size-4" />
				{/if}
			</a>
		</li>
	{/each}
</ul>
