<script lang="ts">
	import Rail from "@hmziqrs/brand-svelte/components/rail.svelte";

	const groups = [
	  {
	    title: "Start",
	    items: [
	      { id: "intro", label: "Introduction", href: "/docs/" },
	      { id: "rail", label: "Rail", href: "/docs/components/rail/", badge: "New" },
	    ],
	  },
	  {
	    title: "Reference",
	    items: [
	      {
	        id: "drivers",
	        label: "Drivers",
	        children: [
	          { id: "route", label: "Route", href: "/docs/components/rail/#route" },
	          { id: "scrollspy", label: "Scroll-spy", href: "/docs/components/rail/#scrollspy" },
	        ],
	      },
	      { id: "source", label: "Source", href: "https://github.com/hmziqrs/brand", external: true },
	    ],
	  },
	];
</script>

<Rail {groups} driver="route" current="rail" marker label="Docs" />
