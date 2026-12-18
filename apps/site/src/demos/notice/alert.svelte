<script lang="ts">
	import { Alert, AlertDescription, AlertTitle } from "@hmziqrs/brand-svelte/ui/alert";
	import Info from "@lucide/svelte/icons/info";
</script>

<div class="flex w-full min-w-0 flex-col gap-4">
	<Alert>
		<Info class="lucide" />
		<AlertTitle>Heads up</AlertTitle>
		<AlertDescription>Changes apply to new invoices only.</AlertDescription>
	</Alert>
</div>
