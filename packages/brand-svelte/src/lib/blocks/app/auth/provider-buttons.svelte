<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import type { HTMLAttributes } from "svelte/elements";
	import { Button } from "$brand/ui/button/index.js";
	import { cn } from "$brand/utils.js";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import type { ProviderButtonsProps } from "@hmziq/brand-core/props";
	import type { Provider } from "./types.js";

	type Props = Omit<ProviderButtonsProps, "providers"> & { providers: Provider[] } & Omit<HTMLAttributes<HTMLDivElement>, "class"> & { class?: string };

	let { providers, class: className, ...rest }: Props = $props();

	let chosen = $state<string | undefined>();
</script>

<div data-slot="provider-buttons" class={cn("flex flex-col gap-2", className)} {...rest}>
	{#each providers as provider (provider.id)}
		{@const picked = chosen === provider.id}
		{@const others = chosen !== undefined && !picked}
		<!-- data-sveltekit-reload: the href starts the provider's flow at a
			server endpoint (or an outside redirect), so the link takes a full
			navigation — the client router must not try it as a page. -->
		<Button
			variant="outline"
			href={provider.href}
			data-provider={provider.id}
			data-chosen={picked ? "true" : undefined}
			aria-disabled={others ? "true" : undefined}
			data-sveltekit-reload=""
			class={cn("w-full data-[chosen]:hover:bg-transparent", others && "pointer-events-none opacity-50")}
			onclick={() => (chosen = provider.id)}
		>
			<span data-provider-icon class={picked ? "hidden" : undefined}>{#if typeof provider.icon === "function"}{@render provider.icon()}{:else}<BrandIcon icon={provider.icon} />{/if}</span>
			<span data-provider-spinner class={picked ? undefined : "hidden"}>
				<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
			</span>
			Continue with {provider.label}
		</Button>
	{/each}
</div>
