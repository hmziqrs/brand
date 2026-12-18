<script lang="ts">
	import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@hmziqrs/brand-svelte/ui/card";
</script>

<Card class="max-w-sm">
	<CardHeader>
		<CardTitle>Project status</CardTitle>
		<CardDescription>Checked every weekday morning.</CardDescription>
	</CardHeader>
	<CardContent>
		<p class="text-sm text-foreground">Three builds passed overnight. One review is still open.</p>
	</CardContent>
	<CardFooter>
		<span class="text-sm text-muted-foreground">Last checked at 9:00</span>
	</CardFooter>
</Card>
