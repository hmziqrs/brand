<script lang="ts">
	import PanelLeft from "@lucide/svelte/icons/panel-left";
	import { Button } from "$brand/ui/button/index.js";
	import { useSidebar } from "$brand/ui/sidebar/index.js";
	import { cn } from "$brand/utils.js";

	let { class: className }: { class?: string } = $props();

	const sidebar = useSidebar();

	const collapse = $derived(sidebar.state === "expanded" && !sidebar.isMobile);
</script>

<Button
	variant="ghost"
	size="icon-sm"
	data-sidebar="trigger"
	class={cn("shrink-0", className)}
	onclick={() => sidebar.toggle()}
>
	<PanelLeft class="lucide cn-rtl-flip" aria-hidden="true" />
	<span class="sr-only" hidden={collapse}>Open menu</span>
	<span class="sr-only" hidden={!collapse}>Collapse menu</span>
</Button>
