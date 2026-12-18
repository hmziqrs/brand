<script lang="ts">
  import Card from "./card.svelte";
  let { children } = $props();
</script>

<Card class="p-6 rounded-xl">
  <h2>Title</h2>
  {@render children?.()}
</Card>
