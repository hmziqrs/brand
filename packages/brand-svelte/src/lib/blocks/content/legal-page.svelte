<script lang="ts">
	import { tick } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { legalOther, toLegalDocument } from "@hmziq/brand-core/legal-page";
	import type { LegalPageProps } from "@hmziq/brand-core/props";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { Button } from "$brand/ui/button/index.js";
	import LegalDocument from "$brand/blocks/content/legal-document.svelte";

	let {
		docs,
		class: className,
		...rest
	}: LegalPageProps & Omit<HTMLAttributes<HTMLDivElement>, keyof LegalPageProps> & { class?: string } = $props();

	const site = brandSite();
	const many = $derived(docs.length > 1);

	// svelte-ignore state_referenced_locally
	let active = $state<string>(docs[0].id);
	let root = $state<HTMLElement>();

	$effect(() => {
		const el = root;
		if (!el) return;

		const show = async (id: string, focus = false) => {
			active = id;
			await tick();
			if (focus) el.querySelector<HTMLElement>(`[data-legal-doc="${CSS.escape(id)}"] [data-legal-tab="${CSS.escape(id)}"]`)?.focus();
		};

		const onClick = (event: MouseEvent) => {
			const target = event.target as HTMLElement;
			const tab = target.closest<HTMLElement>("[data-legal-tab]");
			if (tab?.dataset.legalTab) return show(tab.dataset.legalTab, true);
			const swap = target.closest<HTMLElement>("[data-legal-swap]");
			if (swap?.dataset.legalSwap) {
				show(swap.dataset.legalSwap);
				window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "auto" });
			}
		};

		const fromHash = async () => {
			const id = decodeURIComponent(location.hash.slice(1));
			if (!id) return;
			const target = document.getElementById(id);
			const doc = target?.closest<HTMLElement>("[data-legal-doc]");
			if (target && doc?.hidden && doc.dataset.legalDoc && el.contains(doc)) {
				await show(doc.dataset.legalDoc);
				target.scrollIntoView();
			}
		};

		el.addEventListener("click", onClick);
		window.addEventListener("hashchange", fromHash);
		void fromHash();
		return () => {
			el.removeEventListener("click", onClick);
			window.removeEventListener("hashchange", fromHash);
		};
	});
</script>

<div bind:this={root} data-slot="legal-page" class={cn("flex flex-col", className)} {...rest}>
	{#each docs as d (d.id)}
		{@const other = many ? legalOther(docs, d.id) : undefined}
		{#snippet tabs()}
			<nav aria-label={site.strings.legal.documents} class="flex flex-wrap gap-2">
				{#each docs as tab (tab.id)}
					<Button
						variant={tab.id === d.id ? "secondary" : "ghost"}
						size="sm"
						type="button"
						data-legal-tab={tab.id}
						aria-pressed={tab.id === d.id ? "true" : "false"}
					>
						{tab.tab}
					</Button>
				{/each}
			</nav>
		{/snippet}
		{#snippet swap()}
			<Button variant="outline" type="button" data-legal-swap={other?.id}>{d.other}</Button>
		{/snippet}
		<LegalDocument
			doc={toLegalDocument(d)}
			id={`legal-doc-${d.id}`}
			data-legal-doc={d.id}
			hidden={d.id !== active}
			nav={many ? tabs : undefined}
			aside={other ? swap : undefined}
		/>
	{/each}
</div>
