<script lang="ts">
	import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "$brand/ui/carousel/index.js";
</script>

<Carousel class="mx-12 w-80 max-w-full">
	<CarouselContent>
		{#each Array(5) as _, index (index)}
			<CarouselItem>
				<div class="flex aspect-square items-center justify-center rounded-card border bg-card p-6">
					<span class="font-semibold text-section">{index + 1}</span>
				</div>
			</CarouselItem>
		{/each}
	</CarouselContent>
	<CarouselPrevious />
	<CarouselNext />
</Carousel>
