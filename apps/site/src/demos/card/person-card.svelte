<script lang="ts">
	import PersonCard from "@hmziqrs/brand-svelte/components/person-card.svelte";
	import { siGithub, siX } from "@hmziqrs/brand-core/brand-icons";
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<PersonCard name="Priya Nair" role="Operations" bio="Runs the weekly planning meeting." links={[{ label: "GitHub", href: "https://github.com", icon: siGithub }]} />
	<PersonCard name="Lucas Moreira" role="Design" bio="Draws the first screens for each project." links={[{ label: "X", href: "https://x.com", icon: siX }]} />
</div>
<div class="mt-4 max-w-sm">
	<PersonCard variant="row" name="Kenji Mori" role="Engineering" />
</div>
