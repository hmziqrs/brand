<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { brandStrings } from "$brand/site.js";
	import CopyButton from "$brand/components/copy-button.svelte";
	import type { LinkBarProps } from "@hmziqrs/brand-core/props";

	let { url, label = brandStrings().share.copy, class: className }: LinkBarProps & { class?: string } = $props();
</script>

<div data-slot="link-bar" class={cn("flex w-fit max-w-full min-w-0 items-center gap-4 rounded-card border py-2 pr-2 pl-6", className)}>
	<code class="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap">{url.replace("https://", "")}</code>
	<CopyButton text={url} {label} />
</div>
