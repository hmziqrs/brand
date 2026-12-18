<script lang="ts">
	import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@hmziqrs/brand-svelte/ui/collapsible";
</script>

<div class="flex w-full max-w-md flex-col">
	<Collapsible>
		<CollapsibleTrigger class="text-start text-sm font-medium underline underline-offset-4">Usage notes</CollapsibleTrigger>
		<CollapsibleContent class="pt-3 text-sm text-muted-foreground">
			A collapsible shows or hides one region. Use an accordion when several regions belong together.
		</CollapsibleContent>
	</Collapsible>
</div>
