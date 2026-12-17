<script lang="ts">
	import { Rail } from "@hmziqrs/brand-svelte";

	const items = [
	{ id: "setup", label: "Setup" },
	{ id: "build", label: "Build" },
	{ id: "ship", label: "Ship" },
];
</script>

<Rail {items} numbered label="Steps" />
