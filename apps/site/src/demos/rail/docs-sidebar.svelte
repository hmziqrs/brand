<script lang="ts">
	import DocsSidebar from "@hmziqrs/brand-svelte/blocks/content/docs-sidebar.svelte";

	const menu = [
		{ group: "Getting started", pages: [{ title: "Introduction", slug: "index" }] },
		{
			group: "Components",
			pages: [
				{ title: "Rail", slug: "rail" },
				{
					title: "Reference",
					children: [
						{ title: "Drivers", href: "/docs/components/rail/#route" },
						{ title: "Props", href: "/docs/components/rail/#props" },
					],
				},
			],
		},
	];
	const hrefs: Record<string, string> = { index: "/docs/", rail: "/docs/components/rail/" };
	const hrefForSlug = (slug: string) => hrefs[slug] ?? "/docs/";
</script>

<DocsSidebar {menu} currentSlug="rail" {hrefForSlug} />
