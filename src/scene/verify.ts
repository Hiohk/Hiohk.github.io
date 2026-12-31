type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widget: string) => void;
};
const client = window as Window & { turnstile?: Turnstile };

async function loadClient() {
  if (client.turnstile) return client.turnstile;
  const script = document.createElement("script");
  script.src =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(reject, 12000);
      script.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject();
      };
      document.head.append(script);
    });
  } catch (error) {
    script.remove();
    throw error;
  }
  if (!client.turnstile) throw Error();
  return client.turnstile as Turnstile;
}

// Mount only after a valid submit. Each attempt gets a fresh single-use token.
export async function verifyPostcard(sitekey: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const api = await loadClient();
  signal.throwIfAborted();
  const slot = document.querySelector<HTMLElement>(".verification")!;
  let id: string | undefined;
  let timer = 0;
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = window.setTimeout(reject, 120000);
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      id = api.render(slot, {
        sitekey,
        action: "postcard",
        appearance: "interaction-only",
        size: slot.clientWidth < 300 ? "compact" : "flexible",
        language: "zh-cn",
        retry: "never",
        callback: resolve,
        "error-callback": () => {
          reject();
          return true;
        },
        "timeout-callback": reject,
        "expired-callback": reject,
        "before-interactive-callback": () =>
          slot.scrollIntoView({ block: "nearest" }),
      });
    });
  } finally {
    clearTimeout(timer);
    if (id !== undefined) api.remove(id);
  }
}
