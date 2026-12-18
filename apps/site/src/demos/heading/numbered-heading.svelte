<script lang="ts">
	import AccentTitle from "@hmziqrs/brand-svelte/blocks/sections/accent-title.svelte";
	import NumberedHeading from "@hmziqrs/brand-svelte/components/numbered-heading.svelte";
</script>

	<div class="flex min-w-0 flex-col gap-4">
	  <div class="flex items-baseline gap-3">
	    <NumberedHeading number={1} />
	    <AccentTitle as="h3" title="Install the package" />
	  </div>
	  <div class="flex items-baseline gap-3">
	    <NumberedHeading number={2} />
	    <AccentTitle as="h3" title="Add the heading" />
	  </div>
	</div>
