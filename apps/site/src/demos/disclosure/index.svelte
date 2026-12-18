<script lang="ts">
	import { Question, Questions } from "@hmziqrs/brand-svelte";
</script>

<Questions>
	<Question question="What is a Question?" open>
		A row that opens to show an answer. It uses a native details element, so it works without JavaScript.
	</Question>
	<Question question="Can I show a number?">
		Pass a number to replace the marker with a numbered heading.
	</Question>
	<Question question="Can I add a topic?">
		Pass a topic to show a tag after the question text.
	</Question>
</Questions>
