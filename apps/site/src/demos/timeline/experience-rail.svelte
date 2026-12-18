<script lang="ts">
	import { Timeline } from "@hmziqrs/brand-svelte";

	const roles = [
		{ year: "2020", dates: "2020 to 2023", org: "Acme", role: "Engineer", line: "Built the design system.", now: false },
		{ year: "2024", dates: "2024 to now", org: "Brand", role: "Lead", line: "Runs the kit.", now: true },
	];
</script>

<Timeline
	items={roles}
	variant="axis"
	current={(role) => role.now}
	class="grid gap-x-8 gap-y-12 overflow-hidden sm:grid-cols-2 xl:grid-cols-3"
>
	{#snippet item(role)}
		<p class="text-title leading-none font-medium text-foreground tabular-nums">{role.year}</p>
		<p class={role.now ? "mt-3 text-sm text-brand-ink" : "mt-3 text-sm text-muted-foreground"}>{role.dates}</p>
		<p class="mt-2 text-base font-medium text-foreground">{role.org}</p>
		<p class="text-sm text-foreground/80">{role.role}</p>
		<p class="mt-2 text-sm text-foreground/85">{role.line}</p>
	{/snippet}
</Timeline>
