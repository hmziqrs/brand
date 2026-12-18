<script lang="ts">
	import SettingRow from "@hmziqrs/brand-svelte/blocks/app/settings/setting-row.svelte";
	import { Switch } from "@hmziqrs/brand-svelte/ui/switch";

	let weekly = $state(true);
	let status = $state<"idle" | "saving" | "saved">("idle");
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => () => clearTimeout(timer));

	function save(checked: boolean) {
		weekly = checked;
		status = "saving";
		clearTimeout(timer);
		timer = setTimeout(() => (status = "saved"), 600);
	}
</script>

<div class="w-full max-w-2xl">
	<SettingRow
		label="Weekly summary email"
		description="Every Monday, with the week's numbers."
		for="setting-weekly"
		orientation="horizontal"
		{status}
	>
		{#snippet children({ id, describedBy })}
			<Switch {id} checked={weekly} onCheckedChange={save} aria-describedby={describedBy} />
		{/snippet}
	</SettingRow>
</div>
