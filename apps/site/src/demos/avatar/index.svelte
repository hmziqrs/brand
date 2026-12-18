<script lang="ts">
	import { Avatar, AvatarFallback, AvatarImage } from "@hmziqrs/brand-svelte/ui/avatar";

	const variants = ["default", "primary", "secondary", "info", "success", "warning", "error"] as const;
</script>

<div class="flex flex-wrap items-center gap-4">
	<Avatar>
		<AvatarImage src="/media/logo/mark-1024.png" alt="Brand mark" />
		<AvatarFallback>MC</AvatarFallback>
	</Avatar>
	<Avatar>
		<AvatarFallback>MC</AvatarFallback>
	</Avatar>
</div>
<div class="flex flex-wrap items-center gap-4">
	{#each variants as variant (variant)}
		<Avatar {variant}>
			<AvatarFallback>MC</AvatarFallback>
		</Avatar>
	{/each}
</div>
