<script lang="ts">
	import NavBar from "@hmziqrs/brand-svelte/components/nav-bar.svelte";

	const links = [
		{ label: "Docs", href: "/docs/" },
		{
			label: "Guides",
			children: [
				{ label: "Setup", href: "/docs/setup/", description: "Install and configure" },
				{ label: "Install", href: "/docs/install/", description: "Add the kit to a project" },
			],
		},
		{ label: "Changelog", href: "/changelog/" },
		{ label: "Tokens", href: "/docs/foundations/color/" },
	];
</script>

<NavBar
	sticky={false}
	wordmark="Field Notes"
	{links}
	variant="centered"
	currentPath="/changelog/"
	cta={false}
	github={false}
/>
