<script lang="ts">
	import * as Empty from "@hmziqrs/brand-svelte/ui/empty";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import Cloud from "@lucide/svelte/icons/cloud";
</script>

<Empty.Root class="border border-dashed">
	<Empty.Header>
		<Empty.Media variant="icon"><Cloud class="lucide" aria-hidden="true" /></Empty.Media>
		<Empty.Title>No files yet</Empty.Title>
		<Empty.Description>Upload files to see them here.</Empty.Description>
	</Empty.Header>
	<Empty.Content>
		<Button variant="outline" size="sm">Upload files</Button>
	</Empty.Content>
</Empty.Root>
