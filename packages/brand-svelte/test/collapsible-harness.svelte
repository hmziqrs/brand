<script lang="ts">
	import Info from "@lucide/svelte/icons/info";
	import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "$brand/ui/collapsible/index.js";
</script>

<Collapsible class="w-96">
	<CollapsibleTrigger class="flex gap-2">
		<h3 class="font-semibold">Can I use this in my project?</h3>
		<Info class="lucide size-6" />
	</CollapsibleTrigger>
	<CollapsibleContent>
		Yes. Free to use for personal and commercial projects. No attribution required.
	</CollapsibleContent>
</Collapsible>
