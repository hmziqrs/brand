<script lang="ts">
	import { Avatar, AvatarFallback, AvatarImage } from "@hmziqrs/brand-svelte/ui/avatar";
</script>

<div class="flex flex-wrap items-center gap-4">
	<Avatar size="sm">
		<AvatarImage src="/media/logo/mark-1024.png" alt="Brand mark" />
		<AvatarFallback>AL</AvatarFallback>
	</Avatar>
	<Avatar size="lg">
		<AvatarFallback>AL</AvatarFallback>
	</Avatar>
</div>
