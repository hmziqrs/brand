<script lang="ts">
	import { HoverCard, HoverCardContent, HoverCardTrigger } from "@hmziqrs/brand-svelte/ui/hover-card";
</script>

<p class="min-w-0 text-sm">
	Read the
	<HoverCard>
		<HoverCardTrigger href="/docs/components/rail/" class="font-medium underline underline-offset-4">Rail</HoverCardTrigger>
		<HoverCardContent>
			<div class="flex flex-col gap-1">
				<p class="font-medium">Rail</p>
				<p class="text-muted-foreground">Vertical link rail with route, scroll-spy and static drivers.</p>
			</div>
		</HoverCardContent>
	</HoverCard>
	page for details.
</p>
