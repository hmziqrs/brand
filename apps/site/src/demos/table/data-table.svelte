<script lang="ts">
	import { DataTable } from "@hmziqrs/brand-svelte";
</script>

<DataTable
	columns={["Plan", "Seats", "Price"]}
	rows={[
		["Starter", "1", "Free"],
		["Team", "10", "$12 per seat"],
		["Business", "Unlimited", "Contact sales"],
	]}
/>
