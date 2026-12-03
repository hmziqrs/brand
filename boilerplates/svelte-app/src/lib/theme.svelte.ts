const key = 'theme';

export type Theme = 'light' | 'dark' | 'system';

export function applyTheme(theme: Theme): boolean {
	const dark =
		theme === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
	document.documentElement.classList.toggle('dark', dark);
	try {
		localStorage.setItem(key, theme);
	} catch {
	}
	return dark;
}

export function toggleTheme() {
	const dark = document.documentElement.classList.toggle('dark');
	try {
		localStorage.setItem(key, dark ? 'dark' : 'light');
	} catch {
	}
}
