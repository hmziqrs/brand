<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { FooterShellProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/brand-utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import FooterBottom from "./footer-bottom.svelte";
	import FooterFamily from "./footer-family.svelte";
	import "@hmziqrs/brand-core/footer-veil.css";

	let {
		family = true,
		size = "wide",
		credit = true,
		veil = false,
		stage,
		brand,
		columns,
		legal,
		legalAfter,
		end,
		children,
		class: className,
		...rest
	}: FooterShellProps &
		Omit<HTMLAttributes<HTMLElement>, keyof FooterShellProps | "children" | "class"> & {
			class?: string;
			stage?: Snippet;
			brand?: Snippet;
			columns?: Snippet;
			legal?: string | Snippet;
			legalAfter?: string | Snippet;
			end?: Snippet;
			children?: Snippet;
		} = $props();

	const familyProps = $derived(typeof family === "object" ? family : {});
</script>

<footer data-slot="footer-shell" data-veil={veil ? "" : undefined} class={cn("relative bg-background text-foreground", !veil && "border-t border-border", stage && "isolate overflow-hidden", className)} {...rest}>
	{#if stage}<div aria-hidden="true" data-slot="footer-stage" class="absolute inset-0 -z-10 overflow-hidden">{@render stage()}</div>{/if}
	<div data-slot="footer-body" class={veil ? undefined : "contents"}>
		<Container {size} class="flex flex-col gap-16 pt-16">
			{#if brand || columns}
				<div data-slot="footer-lead" class="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
					<div class="flex min-w-0 flex-col gap-6">{@render brand?.()}</div>
					{@render columns?.()}
				</div>
			{/if}
			{#if family}<FooterFamily {...familyProps} class={veil ? undefined : "border-t border-border pt-8"} />{/if}
		</Container>
	</div>
	{@render children?.()}
	<Container {size} class={cn("mt-12 pb-12", veil && "relative")}>
		<FooterBottom {credit} {legal} {legalAfter} {end} class={veil ? "border-t-0" : undefined} />
	</Container>
</footer>
