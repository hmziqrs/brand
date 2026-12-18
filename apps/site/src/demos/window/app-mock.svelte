<script lang="ts">
	import AppMock from "@hmziqrs/brand-svelte/components/app-mock.svelte";
</script>

<div class="grid gap-6 sm:grid-cols-2">
	<div class="sm:col-span-2">
		<AppMock kind="desktop" />
	</div>
	<AppMock kind="phone" />
	<AppMock kind="web" />
	<AppMock kind="terminal" />
</div>
