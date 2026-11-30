<!-- Filters coins by name, ticker or chain ("usdt", "tron", "base"). -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Search from "@lucide/svelte/icons/search";
	import { Input } from "$brand/ui/input/index.js";

	let { value = $bindable(""), class: className }: { value?: string; class?: string } = $props();
</script>

<div data-slot="donate-search" class={cn("relative", className)}>
	<Search class="lucide pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
	<Input bind:value type="search" placeholder="Search coins or chains: USDT, Tron, Base…" aria-label="Search coins or chains" class="h-10 pl-9 shadow-none dark:bg-transparent" />
</div>
