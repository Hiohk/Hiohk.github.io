import {
  changes,
  current,
  library,
  track,
  step,
  select,
  setupQueue,
} from "./playlist";

const trigger = document.querySelector<HTMLButtonElement>("#site-music")!;
const panel = document.querySelector<HTMLElement>("#music-panel")!;
const play = panel.querySelector<HTMLButtonElement>(".play")!;
const [mute, collapse] =
  panel.querySelectorAll<HTMLButtonElement>(".volume button");
const [seek, volume] = panel.querySelectorAll("input");
const [elapsed, total] = panel.querySelectorAll(".times span");
const status = panel.querySelector('[role="status"]')!;
const session = navigator.mediaSession;
const key = "hakliu.glimmer";
let failed = false;

try {
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  for (const song of library) {
    const position =
      saved?.positions?.[song.id] ?? (song === library[0] ? saved?.time : 0);
    if (Number.isFinite(position) && position > 0) song.position = position;
  }
  const previous = library.find((song) => song.id === saved?.song);
  if (previous) select(previous, false);
  track.volume =
    Number.isFinite(saved?.volume) && saved.volume >= 0 && saved.volume <= 1
      ? saved.volume
      : 0.16;
  track.muted = saved?.muted === true;
} catch {
  track.volume = 0.16;
}
function save() {
  if (track.readyState >= 1) current.position = track.currentTime;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        song: library.includes(current) ? current.id : library[0].id,
        positions: Object.fromEntries(
          library.map(({ id, position }) => [id, position]),
        ),
        volume: track.volume,
        muted: track.muted,
      }),
    );
  } catch {
    // Playback remains available with storage disabled.
  }
}
function time(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
function range(input: HTMLInputElement, value: number, label: string) {
  input.value = String(value);
  input.setAttribute("aria-valuetext", label);
  input.style.setProperty(
    "--fill",
    `${(100 * value) / Number(input.max) || 0}%`,
  );
}
function progress() {
  const ready = Number.isFinite(track.duration) && track.duration > 0;
  const seconds = ready ? track.currentTime : current.position;
  elapsed.textContent = time(seconds);
  total.textContent = ready ? time(track.duration) : "–:––";
  seek.disabled = !ready;
  seek.max = ready ? String(track.duration) : "0";
  range(seek, ready ? seconds : 0, time(seconds));
}
function sound() {
  const value = track.muted ? 0 : Math.round(track.volume * 100);
  mute.ariaPressed = String(!value);
  range(volume, value, `${value}%`);
}
function sync() {
  const playing = !failed && !track.paused;
  trigger.toggleAttribute("data-playing", playing);
  play.toggleAttribute("data-playing", playing);
  play.toggleAttribute("data-error", failed);
  play.ariaLabel = failed ? "重试播放" : playing ? "暂停" : "播放";
  status.textContent = failed
    ? "播放失败，请重试"
    : playing
      ? track.readyState < 3
        ? "加载中…"
        : "正在播放"
      : track.readyState
        ? "已暂停"
        : current.position
          ? "继续播放"
          : "未播放";
  trigger.ariaLabel = `背景音乐播放器，${status.textContent}`;
  if (session && track.currentSrc) {
    session.playbackState = playing ? "playing" : "paused";
  }
}
function fail() {
  failed = true;
  track.pause();
  sync();
}
async function start() {
  if (!track.hasAttribute("src")) track.src = current.url;
  else if (failed || track.error) track.load();
  failed = false;
  try {
    await track.play();
    if (session && "MediaMetadata" in window)
      session.metadata = new MediaMetadata({ title: current.title });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    fail();
  }
}
changes.addEventListener("play", start);
changes.addEventListener("change", () => {
  failed = !!track.error;
  const title = panel.querySelector("strong")!;
  title.title = title.textContent = current.title;
  panel.toggleAttribute("data-multiple", !track.loop);
  panel.dataset.art = library.includes(current) ? current.id : "local";
  progress();
  sync();
});
for (const button of panel.querySelectorAll<HTMLButtonElement>("[data-skip]"))
  button.onclick = () => step(Number(button.dataset.skip));
track.onloadedmetadata = () => {
  if (current.position > 0 && current.position < track.duration)
    track.currentTime = current.position;
  progress();
};
track.ondurationchange = progress;
track.ontimeupdate = () => {
  progress();
  if (Math.abs(track.currentTime - current.position) >= 2) save();
};
track.onseeked = save;
track.onerror = fail;
track.onplay = track.onplaying = track.onwaiting = sync;
track.onpause = () => {
  save();
  sync();
};
track.onvolumechange = () => {
  sound();
  save();
};
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
play.onclick = () => (track.paused ? void start() : track.pause());
seek.oninput = () => {
  track.currentTime = seek.valueAsNumber;
  progress();
};
volume.oninput = () => {
  track.muted = false;
  track.volume = volume.valueAsNumber / 100;
  sound();
};
mute.onclick = () => {
  if (!track.volume) {
    track.volume = 0.16;
    track.muted = false;
  } else track.muted = !track.muted;
};
if (session) {
  session.setActionHandler("play", start);
  session.setActionHandler("pause", () => track.pause());
}

function anchor() {
  const { bottom, right } = trigger.getBoundingClientRect();
  panel.style.setProperty(
    "--anchor-x",
    `${Math.max(12, innerWidth - right - 16)}px`,
  );
  panel.style.setProperty("--anchor-y", `${bottom + 12}px`);
}
function close(restore = false) {
  if (panel.closest("#music-space")) return;
  panel.hidden = true;
  trigger.ariaExpanded = "false";
  if (restore) trigger.focus({ preventScroll: true });
}
trigger.onclick = () => {
  if (!panel.hidden) return close(true);
  anchor();
  panel.hidden = false;
  trigger.ariaExpanded = "true";
  play.focus({ preventScroll: true });
};
collapse.onclick = () => close(true);
document.addEventListener(
  "keydown",
  (event) => {
    if (panel.hidden || trigger.hidden || event.key !== "Escape") return;
    event.stopPropagation();
    close(true);
  },
  true,
);
panel.onkeydown = (event) => event.stopPropagation();
function outside(event: Event) {
  if (panel.hidden || !(event.target instanceof Node)) return;
  if (!panel.contains(event.target) && !trigger.contains(event.target)) close();
}
document.addEventListener("pointerdown", outside);
document.addEventListener("focusin", outside);
function layout() {
  const full = !!panel.closest("#music-space");
  panel.hidden = !full;
  panel.setAttribute("role", full ? "group" : "dialog");
  trigger.hidden = full;
}
document.addEventListener("astro:after-swap", layout);
document.addEventListener("astro:before-swap", () => {
  panel.hidden = true;
  trigger.ariaExpanded = "false";
});
window.addEventListener("resize", () => {
  if (!panel.hidden) anchor();
});
setupQueue();
sound();
layout();
export {};
