<script lang="ts">
	import Plus from "@lucide/svelte/icons/plus";
	import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "$brand/ui/tooltip/index.js";
</script>

<TooltipProvider>
	<Tooltip>
		<TooltipTrigger>
			<Plus class="lucide h-4 w-4" />
			<span class="sr-only">Add</span>
		</TooltipTrigger>
		<TooltipContent side="top">Add to library</TooltipContent>
	</Tooltip>
</TooltipProvider>
