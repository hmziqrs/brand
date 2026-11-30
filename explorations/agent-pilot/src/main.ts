import './app.css';
import { mount } from 'svelte';

const screens = import.meta.glob<{ default: import('svelte').Component }>('./screens/*.svelte');
const params = new URLSearchParams(location.search);
const screen = params.get('screen') ?? 'kit-ui-sdk';
const load = screens[`./screens/${screen}.svelte`];

if (params.has('agent')) {
	const { agentTools, createAgent } = await import('@ui-sdk/core/agent');
	Object.assign(window, { __agent: createAgent(), __agentTools: agentTools });
}

const root = document.getElementById('root')!;
if (load) {
	const { default: Screen } = await load();
	mount(Screen, { target: root });
	document.body.dataset.mounted = '';
} else {
	root.textContent = `No screen named ${screen}.`;
}
