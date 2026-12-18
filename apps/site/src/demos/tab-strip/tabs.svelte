<script lang="ts">
	import { Tabs, TabsContent, TabsList, TabsTrigger } from "@hmziqrs/brand-svelte/ui/tabs";
</script>

<Tabs value="account">
	<TabsList>
		<TabsTrigger value="account">Account</TabsTrigger>
		<TabsTrigger value="password">Password</TabsTrigger>
	</TabsList>
	<TabsContent value="account">
		<p class="text-sm text-muted-foreground">Change the name and email on your account.</p>
	</TabsContent>
	<TabsContent value="password">
		<p class="text-sm text-muted-foreground">Set a new password. Use at least 12 characters.</p>
	</TabsContent>
</Tabs>
