import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openScreen } from './browser.ts';
import { isCorrect } from './task.ts';

const app = 'http://localhost:5410';
const token = randomUUID();
const out = mkdtempSync(path.join(tmpdir(), 'agent-pilot-floor-'));

function client(port: number) {
	return async (tool: string, ...args: string[]) => {
		const response = await fetch(`http://127.0.0.1:${port}`, {
			method: 'POST',
			headers: { authorization: `Bearer ${token}` },
			body: JSON.stringify({ tool, args })
		});
		return response.text();
	};
}

function ref(snapshot: string, pattern: RegExp) {
	const line = snapshot.split('\n').find((text) => pattern.test(text));
	const found = line?.match(/\[ref=(e\d+)\]/)?.[1];
	if (!found) throw new Error(`No element matches ${pattern}`);
	return found;
}

async function browserPath(call: ReturnType<typeof client>) {
	let page = await call('snapshot');
	const find = async (pattern: RegExp) => {
		try {
			return ref(page, pattern);
		} catch {
			page = await call('snapshot');
			return ref(page, pattern);
		}
	};
	page = await call('type', await find(/textbox "Project name"/), 'Atlas');
	page = await call('click', await find(/(button|combobox) "Visibility"/));
	page = await call('click', await find(/option "Internal"/));
	page = await call('click', await find(/tab "Members"/));
	page = await call('click', await find(/button "Actions for Priya Shah"/));
	page = await call('click', await find(/menuitem "Make admin"/));
	page = await call('click', await find(/button "Actions for Tom Becker"/));
	page = await call('click', await find(/menuitem "Remove"/));
	page = await call('click', await find(/button "Remove"/));
	page = await call('click', await find(/tab "Notifications"/));
	page = await call('click', await find(/button "Email"/));
	page = await call('click', await find(/switch "Deploy failures"/));
	page = await call('click', await find(/switch "Weekly digest"/));
	page = await call('click', await find(/button "Save settings"/));
	await call('done');
}

async function agentPath(call: ReturnType<typeof client>) {
	await call(
		'act',
		JSON.stringify({
			steps: [
				{ ref: 'Project name', action: 'setValue', args: ['Atlas'] },
				{ ref: 'Visibility', action: 'setValue', args: ['Internal'] },
				{ ref: 'Priya Shah', action: 'press', args: ['Make admin'] },
				{ ref: 'Tom Becker', action: 'press', args: ['Remove'] },
				{ ref: 'alert-dialog', action: 'press', args: ['Remove'] },
				{ ref: 'Email > Deploy failures', action: 'setChecked', args: [true] },
				{ ref: 'Email > Weekly digest', action: 'setChecked', args: [false] },
				{ ref: 'Save settings', action: 'press' }
			]
		})
	);
	await call('done');
}

const arms = [
	{ screen: 'kit-bits', tools: 'browser', run: browserPath },
	{ screen: 'kit-ui-sdk', tools: 'browser', run: browserPath },
	{ screen: 'kit-ui-sdk', tools: 'agent', run: agentPath }
] as const;

for (const [index, arm] of arms.entries()) {
	const port = 5700 + index;
	const screen = await openScreen({ app, port, token, screen: arm.screen, tools: arm.tools, dir: path.join(out, `${arm.screen}-${arm.tools}`) });
	let failure = '';
	try {
		await arm.run(client(port));
	} catch (error) {
		failure = String((error as Error).message);
	}
	const { calls, chars, saved } = screen.stats;
	console.log(`${arm.screen} + ${arm.tools}: ${calls} calls, ${(chars / 1000).toFixed(1)}k chars read, correct ${isCorrect(saved)}${failure ? `, failed: ${failure}` : ''}`);
	await screen.close();
}
console.log(`Calls: ${out}`);
