<script lang="ts">
	import type { BrandDevCheckProps } from "@hmziqrs/brand-core/props";

	const props: BrandDevCheckProps = $props();

	const warn = (rule: string, el?: Element | null) => {
		console.warn(`[brand] ${rule}`, el ?? "");
	};

	const CODEISH = "code, pre, kbd, samp, var, svg, [data-mono], [data-slot*='code'], [data-slot*='terminal'], [data-slot*='command'], [data-slot*='shell']";

	const visible = (el: Element | null): el is HTMLElement => {
		if (!el || el.closest("[aria-hidden='true'], .sr-only, [hidden], template, script, style, noscript")) return false;
		const box = el.getBoundingClientRect();
		return box.width > 0 && box.height > 0;
	};

	const ownText = (el: Element) => {
		let text = "";
		for (const node of el.childNodes) if (node.nodeType === 3) text += node.textContent;
		return text.trim();
	};

	const checkHeading = () => {
		const h1s = document.querySelectorAll("h1");
		if (h1s.length > 1) warn(`More than one h1 on the page (${h1s.length}). A page has one title.`, h1s[1]);
	};

	const checkTextBeforeHeading = (main: Element, h1: Element) => {
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		let node: Node | null;
		while ((node = walker.nextNode())) {
			const afterHeading = h1.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING;
			if (afterHeading || h1.contains(node)) break;
			const host = node.parentElement;
			if (!node.textContent?.trim() || !visible(host) || host.closest("aside")) continue;
			warn("Text before the page's h1: nothing sits above a page's title. Move it into the lede or the body.", host);
			break;
		}
	};

	const checkLabels = () => {
		const all = document.body.querySelectorAll("*");
		let labels = 0;
		let mono = 0;
		for (let i = 0; i < all.length && (labels < 5 || mono < 5); i++) {
			const el = all[i];
			if (!ownText(el) || !visible(el)) continue;
			const style = getComputedStyle(el);
			const size = parseFloat(style.fontSize) || 16;
			const spacing = parseFloat(style.letterSpacing) || 0;
			if (labels < 5 && style.textTransform === "uppercase" && spacing / size > 0.05) {
				labels++;
				warn("A spaced-out uppercase label. Labels are sentence case: type.label or type.small.", el);
			}
			if (mono < 5 && /mono/i.test(style.fontFamily) && !el.closest(CODEISH)) {
				mono++;
				warn("Monospace outside code. Mono is for code, commands and terminals only.", el);
			}
		}
	};

	const checkBands = () => {
		const bands = document.querySelectorAll(".band-brand, .band-orange");
		if (bands.length > 1) warn(`More than one brand band (${bands.length}). Use it once per page.`, bands[1]);
	};

	const check = () => {
		checkHeading();
		const main = document.querySelector("main");
		const h1 = main?.querySelector("h1");
		if (main && h1) checkTextBeforeHeading(main, h1);
		checkLabels();
		checkBands();
	};

	$effect(() => {
		void props;
		if (!import.meta.env.DEV) return;
		const timer = setTimeout(check, 0);
		return () => clearTimeout(timer);
	});
</script>
