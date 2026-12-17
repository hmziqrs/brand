<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CodeBlock from './code-block.svelte'
	import InlineCode from './inline-code.svelte'

	const rust = `// Register a page once. The sidebar, the ⌘K launcher and links all follow.
pub fn routes(cx: &mut App) -> Vec<Route> {
    vec![
        Route::new(Page::Home).icon("house"),
        Route::new(Page::Settings).icon("settings"),
        Route::new(Page::Diagnostics).dev_only(),
    ]
}`

	const { Story } = defineMeta({
		id: 'custom-code-block',
		title: 'Components/Code & Copy/Code block',
		component: CodeBlock,
		parameters: { layout: 'centered' },
		args: { lang: 'rust', label: 'src/shell/route.rs', code: rust },
		argTypes: {
			lang: { description: 'Language the code is tokenized with.' },
			label: { description: 'File name shown in the label bar.' },
			code: { description: 'The code text to render.' },
		},
	})
</script>

<Story name="Rust" />

<Story name="Command" tags={['!dev', '!autodocs']} args={{ lang: 'bash', label: undefined, code: 'cargo add gpui-query' }} />

<Story
	name="Toml" tags={['!dev', '!autodocs']}
	args={{
		lang: 'toml',
		label: 'Cargo.toml',
		code: `[dependencies]
gpui = "0.2"
gpui-query = { version = "0.4", features = ["persist"] }`,
	}}
/>

<Story name="No copy" tags={['!dev', '!autodocs']} args={{ copy: false, label: undefined }} />

<Story name="Inline" asChild>
	<p class="text-sm text-muted-foreground">
		Run <InlineCode>cargo run</InlineCode> and the app opens with every page working.
	</p>
</Story>

<Story
	name="Tabs" tags={['!dev', '!autodocs']}
	args={{
		label: undefined,
		files: [
			{ label: 'Terminal', code: 'cargo add gpui-query', lang: 'bash' },
			{ label: 'Cargo.toml', code: '[dependencies]\ngpui-query = "0.4"', lang: 'toml' },
		],
	}}
/>
