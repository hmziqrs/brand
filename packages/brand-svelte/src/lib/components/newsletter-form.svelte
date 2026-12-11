<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { NewsletterMessage } from "@hmziqrs/brand-core/data";
	import type { NewsletterFormProps } from "@hmziqrs/brand-core/props";
	import type { Newsletter } from "@hmziqrs/brand-core/vocabulary";
	import { type } from "@hmziqrs/brand-core/recipes";
	import { brandSite, brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import { Input } from "$brand/ui/input/index.js";
	import { Button } from "$brand/ui/button/index.js";

	type Tone = "info" | "success" | "error";
	type Messages = Record<NewsletterMessage, string>;

	const RETRY_AFTER = 600;
	const tones: Record<Tone, string> = { info: "text-muted-foreground", success: "text-success", error: "text-destructive" };

	type SubmitContext = {
		el: HTMLFormElement;
		email: HTMLInputElement;
		json: boolean;
		rename: Record<string, string>;
		current: Messages;
		lock: (locked: boolean) => void;
		resetCaptcha: () => void;
		show: (text: string, tone: Tone) => void;
		countdown: (until: number) => void;
		readJson: (response: Response) => Promise<{ error?: unknown; message?: unknown; retryAfter?: unknown }>;
		fallbackRetry: number;
		retryKey: string;
	};

	function captchaProblem({ el, current, show }: SubmitContext): boolean {
		const box = el.querySelector("[data-newsletter-captcha]");
		if (!box) return false;
		const answers = [...box.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[name], textarea[name]")];
		if (answers.some((input) => input.value)) return false;
		show(current.captcha, "error");
		return true;
	}

	function formBody({ el, email, rename }: SubmitContext): Record<string, string> {
		const body: Record<string, string> = {};
		for (const [name, entry] of new FormData(el)) {
			if (typeof entry === "string") body[rename[name] ?? name] = name === email.name ? entry.trim() : entry;
		}
		return body;
	}

	async function submitNewsletter(ctx: SubmitContext, event: SubmitEvent) {
		const { el, email, json, current, lock, resetCaptcha, show, countdown, readJson, fallbackRetry, retryKey } = ctx;
		if (!email.checkValidity() || !email.value.trim()) {
			event.preventDefault();
			show(current.invalid, "error");
			email.focus();
			return;
		}
		if (captchaProblem(ctx)) {
			event.preventDefault();
			return;
		}
		if (!json) return;
		event.preventDefault();
		const body = formBody(ctx);
		lock(true);
		show(current.sending, "info");
		let response: Response;
		try {
			response = await fetch(el.action, {
				method: "POST",
				headers: { "Content-Type": "application/json", Accept: "application/json" },
				body: JSON.stringify(body),
			});
		} catch {
			lock(false);
			show(current.offline, "error");
			return;
		}
		const data = await readJson(response);
		if (response.ok) {
			const address = email.value.trim();
			lock(false);
			el.reset();
			resetCaptcha();
			show(current.done, "success");
			el.dispatchEvent(new CustomEvent("newsletter:subscribed", { bubbles: true, detail: { email: address } }));
			return;
		}
		if (response.status === 429) {
			const header = Number(response.headers.get("Retry-After"));
			const seconds = Number(data.retryAfter) || (header > 0 ? header : fallbackRetry);
			const until = Date.now() + seconds * 1000;
			try {
				localStorage.setItem(retryKey, String(until));
			} catch {}
			resetCaptcha();
			countdown(until);
			return;
		}
		lock(false);
		resetCaptcha();
		const text = typeof data.error === "string" ? data.error : typeof data.message === "string" ? data.message : current.failed;
		show(text, "error");
	}

	const site = brandSite();
	const t = brandStrings().newsletter;
	const formId = $props.id();

	let {
		variant = "inline",
		config: configProp,
		label = t.label,
		submit = t.submit,
		value,
		prefill = false,
		uid = `newsletter-${formId}`,
		messages: messagesProp,
		note: showNote = true,
		retryAfter,
		captcha,
		noteContent,
		class: className,
		...rest
	}: NewsletterFormProps & {
		captcha?: Snippet;
		noteContent?: Snippet;
		class?: string;
	} & Omit<HTMLAttributes<HTMLFormElement>, keyof NewsletterFormProps | "children" | "action" | "method"> = $props();

	let form = $state<HTMLFormElement>();

	const config = $derived<Newsletter | undefined>(
		configProp ?? (site.newsletter ? { ...site.newsletter, action: site.link(site.newsletter.action), page: site.newsletter.page ? site.link(site.newsletter.page) : undefined } : undefined),
	);
	const method = $derived(config?.method ?? (config?.mode === "form" ? "get" : "post"));
	const mode = $derived(config?.mode ?? (method === "get" ? "form" : "json"));
	const field = $derived(config?.rename?.email && mode === "form" ? config.rename.email : "email");
	const messages = $derived<Messages>({
		invalid: t.invalid,
		captcha: t.captcha,
		sending: t.sending,
		done: t.done,
		busy: t.busy,
		failed: t.failed,
		offline: t.offline,
		...messagesProp,
	});
	const inline = $derived(variant === "inline");
	const note = $derived(showNote && (Boolean(noteContent) || Boolean(config?.note)));
	const retry = $derived(Math.max(1, Math.round(retryAfter ?? config?.retryAfter ?? RETRY_AFTER)));

	$effect(() => {
		const el = form;
		if (!el) return;
		const email = el.querySelector<HTMLInputElement>("input[type='email']");
		const message = el.querySelector<HTMLElement>("[data-newsletter-message]");
		const buttons = [...el.querySelectorAll<HTMLButtonElement>("[data-newsletter-submit]")];
		if (!email || !message) return;

		const current = messages;
		const rename: Record<string, string> = config?.rename ?? {};
		const json = mode === "json";
		const action = el.action;
		const retryKey = `newsletter:retry:${action}`;
		const fallbackRetry = retry;
		let timer = 0;
		let alive = true;

		el.noValidate = true;
		if (prefill && !email.value) {
			const fromUrl = new URLSearchParams(location.search).get("email");
			if (fromUrl) email.value = fromUrl;
		}

		const show = (text: string, tone: Tone) => {
			message.textContent = text;
			message.classList.remove(...Object.values(tones));
			message.classList.add(tones[tone]);
		};
		const clear = () => {
			message.textContent = "";
		};
		const lock = (locked: boolean) => {
			email.disabled = locked;
			for (const button of buttons) button.disabled = locked;
		};
		const resetCaptcha = () => {
			const turnstile = (window as Window & { turnstile?: { reset?: (target?: Element) => void } }).turnstile;
			for (const widget of el.querySelectorAll(".cf-turnstile")) turnstile?.reset?.(widget);
		};
		const wait = (seconds: number) => {
			if (seconds < 60) return `${seconds} s`;
			const minutes = Math.ceil(seconds / 60);
			return minutes < 60 ? `${minutes} min` : `${Math.ceil(minutes / 60)} h`;
		};
		const countdown = (until: number) => {
			if (!alive) return;
			window.clearTimeout(timer);
			const tick = () => {
				if (!alive) return;
				const left = Math.ceil((until - Date.now()) / 1000);
				if (left <= 0) {
					timer = 0;
					try {
						localStorage.removeItem(retryKey);
					} catch {}
					lock(false);
					clear();
					return;
				}
				lock(true);
				show(current.busy.replace("{time}", wait(left)), "error");
				timer = window.setTimeout(tick, 1000);
			};
			tick();
		};
		const readJson = async (response: Response): Promise<{ error?: unknown; message?: unknown; retryAfter?: unknown }> => {
			try {
				const data: unknown = await response.json();
				return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
			} catch {
				return {};
			}
		};

		try {
			const saved = Number(localStorage.getItem(retryKey));
			if (saved > Date.now()) countdown(saved);
		} catch {}

		const onSubmit = (event: SubmitEvent) => submitNewsletter({ el, email, json, rename, current, lock, resetCaptcha, show, countdown, readJson, fallbackRetry, retryKey }, event);

		const onInput = () => {
			if (!timer && message.classList.contains(tones.error)) clear();
		};

		el.addEventListener("submit", onSubmit);
		email.addEventListener("input", onInput);
		return () => {
			alive = false;
			window.clearTimeout(timer);
			el.removeEventListener("submit", onSubmit);
			email.removeEventListener("input", onInput);
		};
	});
</script>

<form
	bind:this={form}
	data-slot="newsletter-form"
	data-variant={variant}
	data-mode={mode}
	data-prefill={prefill ? "" : undefined}
	data-rename={mode === "json" && config?.rename ? JSON.stringify(config.rename) : undefined}
	data-messages={JSON.stringify(messages)}
	data-retry={retry}
	action={config?.action}
	method={method}
	id={`${uid}-form`}
	class={cn("flex w-full flex-col gap-3", inline ? "max-w-sm" : "max-w-md", className)}
	{...rest}
>
	{#if inline}
		<div class="flex gap-2">
			<label for={`${uid}-email`} class="sr-only">{label}</label>
			<Input id={`${uid}-email`} name={field} type="email" required {value} placeholder={t.placeholder} autocomplete="email" class="h-9 min-w-0 flex-1 px-2 text-base md:text-sm" />
			<Button type="submit" variant="outline" data-newsletter-submit>{submit}</Button>
		</div>
	{:else}
		<div class="flex flex-col gap-2">
			<label for={`${uid}-email`} class="text-sm font-medium text-foreground">{label}</label>
			<Input id={`${uid}-email`} name={field} type="email" required {value} placeholder={t.placeholder} autocomplete="email" class="h-10" />
		</div>
	{/if}
	{#if captcha}<div data-newsletter-captcha>{@render captcha()}</div>{/if}
	{#if !inline}<Button type="submit" size="lg" class="w-full" data-newsletter-submit>{submit}</Button>{/if}
	<p id={`${uid}-message`} data-newsletter-message role="status" aria-live="polite" class="text-sm empty:hidden"></p>
	{#if note}<div class={type.small}>{#if noteContent}{@render noteContent()}{:else}{config?.note}{/if}</div>{/if}
</form>
