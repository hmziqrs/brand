<script lang="ts">
	import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@hmziqrs/brand-svelte/ui/carousel";

	const slides = [
		{ title: "Buttons", body: "Primary, outline and ghost buttons share one size scale." },
		{ title: "Tags", body: "Short labels mark status, type or release." },
		{ title: "Tabs", body: "Switch between related views without leaving the page." },
	];
</script>

<Carousel class="mx-auto w-full max-w-xs px-12">
	<CarouselContent>
		{#each slides as slide, index (slide.title)}
			<CarouselItem>
				<div class="flex aspect-square flex-col justify-center gap-2 rounded-card border bg-card p-6">
					<span class="text-xs text-muted-foreground"><bdi dir="ltr">{index + 1} of {slides.length}</bdi></span>
					<h3 class="font-semibold">{slide.title}</h3>
					<p class="text-sm text-muted-foreground">{slide.body}</p>
				</div>
			</CarouselItem>
		{/each}
	</CarouselContent>
	<CarouselPrevious class="start-0" />
	<CarouselNext class="end-0" />
</Carousel>
