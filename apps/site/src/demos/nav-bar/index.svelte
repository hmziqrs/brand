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
	];
</script>

<NavBar
	sticky={false}
	wordmark="Field Notes"
	{links}
	currentPath="/docs/"
	cta={{ label: "Get started", href: "/docs/setup/" }}
	github="https://github.com/hmziqrs/brand"
/>
