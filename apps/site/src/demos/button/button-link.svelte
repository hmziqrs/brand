<script lang="ts">
	import { ButtonLink } from "@hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-col gap-4">
	<div class="flex min-w-0 flex-wrap items-center gap-3">
		<ButtonLink href="/docs/components/button/">Button docs</ButtonLink>
		<ButtonLink href="/docs/components/button/" variant="outline" size="sm">Small outline</ButtonLink>
		<ButtonLink href="/docs/components/button/" variant="ghost" size="lg">Large ghost</ButtonLink>
	</div>
	<p class="text-sm text-muted-foreground">Deprecated: use <code>Button</code> with <code>href</code> instead.</p>
</div>
