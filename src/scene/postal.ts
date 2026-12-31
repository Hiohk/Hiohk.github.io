import {
  staticGuestbook,
  endpoint,
  turnstileKey,
  fill,
  readPage,
  samples,
  type Card,
} from "../data/mail";
import { onPage } from "../page";

onPage(".postal", (signal) => {
  const get = <T extends HTMLElement = HTMLElement>(s: string) =>
    document.querySelector<T>(s)!;
  const pile = get(".pile"),
    reader = get<HTMLDialogElement>(".read-mail");
  const cards = [...pile.querySelectorAll<HTMLElement>(".mail-card")];
  const full = get(".read-mail .mail-card");
  const motion = !matchMedia("(prefers-reduced-motion:reduce)").matches;
  let entries: Card[] = samples,
    index = 0,
    more = false,
    cursor: string | number = 0,
    loading = false;

  function draw() {
    cards.forEach((el, i) => {
      el.hidden = i >= entries.length;
      if (!el.hidden) fill(el, entries[(index + i) % entries.length]);
    });
    if (!reader.classList.contains("previewing")) {
      fill(full, entries[index]);
      full.scrollTop = 0;
    }
    get(".source").textContent = entries === samples ? "示例" : "来信";
    const pad = (n: number) => String(n).padStart(2, "0");
    document
      .querySelectorAll(".browse output")
      .forEach(
        (el) =>
          (el.textContent =
            pad(index + 1) + " / " + pad(entries.length) + (more ? "+" : "")),
      );
    document
      .querySelectorAll<HTMLButtonElement>("[data-dir]")
      .forEach((el) => (el.disabled = entries.length === 1));
  }
  async function load() {
    if (loading) return;
    loading = true;
    const status = get(".inbox-status");
    get(".offline").hidden = true;
    status.textContent = "正在加载来信…";
    try {
      let page = await readPage(cursor);
      if (signal.aborted) return;
      // Skip pages containing only unrelated or malformed Issues.
      while (
        page.more &&
        page.cards.length < 2 &&
        page.cursor &&
        page.cursor !== cursor
      ) {
        const next = await readPage(page.cursor);
        if (signal.aborted) return;
        if (next.cursor === page.cursor) break;
        page = { ...next, cards: [...page.cards, ...next.cards] };
      }
      more = page.more;
      if (page.cursor) cursor = page.cursor;
      if (page.cards.length) {
        if (entries === samples) {
          entries = [];
          index = 0;
        }
        for (const row of page.cards) {
          entries.push(row);
        }
      }
      draw();
      status.textContent =
        entries !== samples
          ? ""
          : staticGuestbook
            ? "当前展示示例明信片，仅支持本机预览。"
            : "暂时没有公开来信，先看看示例明信片。";
    } catch {
      if (signal.aborted) return;
      status.textContent = "";
      get(".offline").hidden = false;
    } finally {
      loading = false;
    }
  }
  draw();
  get("#retry-mail").onclick = load;
  load();
  function effect(
    el: HTMLElement,
    frames: Keyframe[],
    duration = 460,
    easing = "cubic-bezier(.2,.78,.22,1)",
  ) {
    if (motion)
      return el.animate(frames, {
        duration,
        easing,
      });
  }
  function turn(dir: number) {
    if (reader.classList.contains("previewing")) return;
    if (entries.length < 2) return;
    if (dir > 1) {
      index = (index + dir) % entries.length;
      draw();
      effect(cards[0], [
        { transform: "translate(14%,25%) rotate(14deg)" },
        { transform: "none" },
      ]);
      return;
    }
    const el = reader.open ? full : cards[0];
    const ghost = el.cloneNode(true) as HTMLElement;
    if (motion) {
      ghost.inert = true;
      ghost.style.cssText =
        "position:absolute;inset:0 auto auto 0;pointer-events:none;z-index:7;view-transition-name:none";
      if (!reader.open) {
        ghost.style.top = el.offsetTop + "px";
        ghost.style.left = el.offsetLeft + "px";
        ghost.style.rotate = "-10deg";
      }
      // Keep the outgoing card above the stack without changing its sibling positions.
      const overlay = document.createElement("div");
      overlay.style.cssText =
        "position:absolute;inset:0;pointer-events:none;z-index:6";
      overlay.append(ghost);
      el.parentElement!.append(overlay);
      const anim = effect(
        ghost,
        [
          { transform: "none", opacity: 1 },
          {
            transform:
              "translate(" + -dir * 55 + "%,-12%) rotate(" + -dir * 17 + "deg)",
            opacity: 0,
          },
        ],
        420,
      )!;
      anim.finished.then(
        () => overlay.remove(),
        () => overlay.remove(),
      );
    }
    index = (index + dir + entries.length) % entries.length;
    draw();
    effect(el, [
      { opacity: 0.4, transform: "translate(" + dir * 13 + "%,8%) rotate(9deg)" },
      { opacity: 1, transform: "none" },
    ]);
    if (more && index >= entries.length - 3) load();
  }
  document
    .querySelectorAll<HTMLElement>("[data-dir]")
    .forEach((el) => (el.onclick = () => turn(Number(el.dataset.dir))));
  document.addEventListener("keydown", (e) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      turn(e.key === "ArrowRight" ? 1 : -1);
    }
  }, { signal });
  let swiped = false;
  for (const area of [pile, full]) {
    let start: number | null = null;
    area.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      start = e.clientX;
      swiped = false;
    };
    area.onpointercancel = () => (start = null);
    area.onpointerup = (e) => {
      if (start !== null && Math.abs(e.clientX - start) > 40) {
        swiped = true;
        turn(Math.sign(start - e.clientX));
      }
      start = null;
    };
    area.ondragstart = (e) => e.preventDefault();
  }
  pile.onclick = (e) => {
    if (swiped && e.detail) return;
    const n = cards.indexOf((e.target as HTMLElement).closest(".mail-card")!);
    if (n > 0) {
      turn(n);
      return;
    }
    reader.showModal();
    full.scrollTop = 0;
    effect(full, [
      { transform: "scale(.65) rotate(-10deg)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ]);
  };
  get(".dismiss").onclick = () => reader.close();
  reader.onclick = (e) => {
    if (e.target === reader) reader.close();
  };
  const form = get<HTMLFormElement>("form"),
    message = get<HTMLTextAreaElement>("textarea"),
    name = get<HTMLInputElement>("[name=name]"),
    submit = get<HTMLButtonElement>("[type=submit]"),
    receipt = get(".receipt");
  const feedback = get(".feedback"),
    count = get("#length");
  let verificationToken: string | undefined,
    verificationExpiresAt = 0,
    verificationPending: Promise<string> | undefined;
  const key = "postcard-draft";
  function requestVerification() {
    if (!turnstileKey) throw Error("Turnstile is not configured");
    if (verificationToken && Date.now() < verificationExpiresAt)
      return Promise.resolve(verificationToken);
    verificationToken = undefined;
    if (!verificationPending) {
      const pending = import("./verify")
        .then(({ verifyPostcard }) => verifyPostcard(turnstileKey, signal))
        .then((token) => {
          verificationToken = token;
          verificationExpiresAt = Date.now() + 4 * 60 * 1000;
          return token;
        });
      verificationPending = pending;
      const clear = () => {
        if (verificationPending === pending) verificationPending = undefined;
      };
      pending.then(clear, clear);
    }
    return verificationPending;
  }
  function draft() {
    return {
      name: name.value,
      message: message.value,
      stamp: Number(new FormData(form).get("stamp")),
    };
  }
  const messageError = get("#message-error");
  function update(showEmpty = message.hasAttribute("aria-invalid")) {
    const n = [...message.value].length;
    count.textContent = n + " / 200";
    count.classList.toggle("over", n > 200);
    const error =
      n > 200
        ? "请再删减 " + (n - 200) + " 个字"
        : !message.value.trim()
          ? "请先写下留言"
          : "";
    message.setCustomValidity(error);
    const hint = showEmpty || n > 200 ? error : "";
    if (messageError.textContent !== hint) messageError.textContent = hint;
    if (hint) message.setAttribute("aria-invalid", "true");
    else message.removeAttribute("aria-invalid");
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    if (saved) {
      name.value = saved.name;
      message.value = saved.message;
      form.querySelector<HTMLInputElement>(
        'input[type=radio][value="' + saved.stamp + '"]',
      )!.checked = true;
    }
  } catch {}
  message.addEventListener("invalid", (event) => {
    event.preventDefault();
    update(true);
    message.focus();
  });
  update();
  if (turnstileKey) {
    form.addEventListener("change", () => {
      if (!form.checkValidity()) return;
      requestVerification().then(
        () => {
          if (!submit.disabled)
            feedback.textContent = "安全验证已完成，可以寄出。";
        },
        () => {
          if (!submit.disabled)
            feedback.textContent = "安全验证未完成，点击寄出可重试。";
        },
      );
    });
  }
  form.oninput = () => {
    update();
    feedback.textContent = "";
    try {
      sessionStorage.setItem(key, JSON.stringify(draft()));
    } catch {}
  };
  function preview() {
    if (!form.reportValidity()) return;
    const data = draft();
    fill(full, {
      ...data,
      name: data.name.trim() || "匿名",
      date: new Date().toISOString().slice(2, 10).replaceAll("-", "."),
    });
    reader.classList.add("previewing");
    reader.showModal();
    full.scrollTop = 0;
    effect(full, [
      { transform: "translateY(15%) rotate(-9deg)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ]);
  }
  if (staticGuestbook) submit.disabled = false;
  else get("#preview-card").onclick = preview;
  reader.onclose = () => {
    if (reader.classList.contains("previewing")) {
      reader.classList.remove("previewing");
      draw();
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    if (staticGuestbook) return preview();
    const data = draft();
    submit.textContent = turnstileKey ? "验证中…" : "寄送中…";
    feedback.textContent = "";
    for (const input of form.querySelectorAll("button,input,textarea"))
      input.setAttribute("disabled", "");
    try {
      let token: string | undefined;
      if (turnstileKey) {
        try {
          token = await requestVerification();
          if (signal.aborted) return;
        } catch {
          feedback.textContent = "安全验证未完成，草稿已保留。请重新寄出。";
          return;
        }
        verificationToken = undefined;
        verificationExpiresAt = 0;
        submit.textContent = "寄送中…";
      }
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(turnstileKey ? { ...data, token } : data),
        signal: AbortSignal.timeout(16000),
      });
      if (turnstileKey && res.status === 403) {
        feedback.textContent = "验证未通过，请重新验证后寄出。";
        return;
      }
      if (res.status === 429) {
        feedback.textContent = turnstileKey
          ? "寄得太快了，请等一分钟再试。"
          : "寄得太快了，请等 30 秒再试。";
        return;
      }
      if (res.status !== 201 || (await res.json()).status !== "pending")
        throw Error();
      if (signal.aborted) return;
      try {
        sessionStorage.removeItem(key);
      } catch {}
      const outgoing = full.cloneNode(true) as HTMLElement;
      outgoing.classList.add("outgoing");
      fill(outgoing, {
        ...data,
        name: data.name || "匿名",
        date: new Date().toISOString().slice(2, 10).replaceAll("-", "."),
      });
      document.body.append(outgoing);
      const anim = effect(
        outgoing,
        [
          { opacity: 0, transform: "translate(-50%,-10%) scale(.68)" },
          {
            opacity: 1,
            transform: "translate(-50%,-50%) rotate(-6deg)",
            offset: 0.36,
          },
          {
            opacity: 1,
            transform: "translate(-50%,-50%) rotate(-6deg)",
            offset: 0.62,
          },
          {
            opacity: 0,
            transform: "translate(65%,-125%) rotate(14deg) scale(.35)",
          },
        ],
        1350,
        "ease-in-out",
      );
      if (anim) await anim.finished.catch(() => {});
      outgoing.remove();
      form.reset();
      update();
      form.hidden = true;
      receipt.hidden = false;
      receipt.focus();
    } catch {
      feedback.textContent =
        "暂时无法确认是否寄出。请保留草稿，稍后再查看，避免重复寄送。";
    } finally {
      submit.textContent = "寄出 ↗";
      for (const input of form.querySelectorAll("button,input,textarea"))
        input.removeAttribute("disabled");
    }
  };
  get(".receipt button").onclick = () => {
    receipt.hidden = true;
    form.hidden = false;
    message.focus();
  };
});
