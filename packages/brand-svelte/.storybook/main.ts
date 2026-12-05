import type { StorybookConfig } from '@storybook/sveltekit'

const config: StorybookConfig = {
	stories: ['../src/lib/**/*.stories.svelte'],
	addons: ['@storybook/addon-a11y', '@storybook/addon-themes', '@storybook/addon-svelte-csf'],
	framework: '@storybook/sveltekit',
	// A missing /favicon.ico falls through to SvelteKit's SSR error page, which
	// crashes on Storybook globals; keep the favicon entry below.
	staticDirs: [
		{ from: '../../../assets/fonts', to: 'fonts' },
		{ from: '../../../assets/logos/exports/hmziq/favicon.ico', to: 'favicon.ico' },
		{ from: '../static', to: '/' },
	],
	core: {
		disableTelemetry: true,
	},
}

export default config
