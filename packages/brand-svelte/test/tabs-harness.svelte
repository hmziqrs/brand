<script lang="ts">
	import { Tabs, TabsContent, TabsList, TabsTrigger } from "$brand/ui/tabs/index.js";
</script>

<Tabs value="account" class="w-96">
	<TabsList class="grid grid-cols-2">
		<TabsTrigger value="account">Account</TabsTrigger>
		<TabsTrigger value="password">Password</TabsTrigger>
	</TabsList>
	<TabsContent value="account">Make changes to your account here.</TabsContent>
	<TabsContent value="password">Change your password here.</TabsContent>
</Tabs>
