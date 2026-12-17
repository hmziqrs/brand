<script lang="ts">
  let { href, children } = $props();
</script>

<a class="ps-4 border-s border-transparent aria-[current]:border-primary" {href}>{@render children()}</a>
