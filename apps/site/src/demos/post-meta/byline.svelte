<script lang="ts">
	import Byline from "@hmziqrs/brand-svelte/blocks/content/byline.svelte";
	import type { Author } from "@hmziqrs/brand-core/vocabulary";

	const author: Author = {
		name: "Mira Chen",
		href: "#",
		socials: [
			{ platform: "x", href: "https://x.com/example" },
			{ platform: "github", href: "https://github.com/example" },
		],
	};
</script>

<Byline {author} />
