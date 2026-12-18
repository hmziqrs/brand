<script lang="ts">
	import Question from "@hmziqrs/brand-svelte/components/question.svelte";
	import Questions from "@hmziqrs/brand-svelte/components/questions.svelte";
</script>

<Questions>
	<Question question="What does the wrapper add?" number={1} open>
		A top border and a maximum width of 52rem. It stacks the Question rows inside it.
	</Question>
	<Question question="Where is it used?" number={2}>
		The FAQ section, FAQ document and FAQ page layouts use it.
	</Question>
	<Question question="Can an answer hold more than text?" number={3}>
		Yes. The answer is a slot, so it can hold any markup.
	</Question>
</Questions>
