export type Line = { time?: number; text: string };
export type Song = {
  id: string;
  title: string;
  url: string;
  position: number;
  style?: string;
  lyrics?: Line[];
};

export const library: Song[] = [
  ["glimmer", "Glimmer", "本站"],
  ["morning-dust", "晨光微尘", "轻钢琴"],
  ["paper-rain", "雨落纸页", "雨声 · 电钢琴"],
  ["blue-window", "蓝调窗口", "Lo-fi 爵士"],
  ["zero-orbit", "失重轨道", "氛围电子"],
].map(([id, title, style]) => ({
  id,
  title,
  style,
  url: `/audio/${id}.mp3`,
  position: 0,
}));
export const queue = [...library];
export let current = queue[0];
export const track = document.querySelector<HTMLAudioElement>("#site-track")!;
export const changes = new EventTarget();
const session = navigator.mediaSession;

function refresh() {
  changes.dispatchEvent(new Event("change"));
}

export function setupQueue() {
  track.loop = queue.length === 1;
  if (session) {
    try {
      session.setActionHandler("nexttrack", track.loop ? null : () => step(1));
      session.setActionHandler(
        "previoustrack",
        track.loop ? null : () => step(-1),
      );
    } catch (error) {
      if (!(
        error instanceof DOMException && error.name === "NotSupportedError"
      ))
        throw error;
    }
  }
  refresh();
}

export function append(files: File[]) {
  let added = 0;
  for (const file of files) {
    const id = JSON.stringify([file.name, file.size, file.lastModified]);
    if (queue.some((song) => song.id === id)) continue;
    if (
      !file.size ||
      (!file.type.startsWith("audio/") &&
        !/\.(mp3|wav|flac|aac|m4a|ogg|opus|webm)$/i.test(file.name))
    )
      continue;
    queue.push({
      id,
      title: file.name.replace(/\.[^.]+$/, "") || file.name,
      url: URL.createObjectURL(file),
      position: 0,
    });
    added++;
  }
  if (added) setupQueue();
  return added;
}

export function select(song: Song, play = true) {
  if (song !== current) {
    if (track.readyState >= 1 && !track.ended)
      current.position = track.currentTime;
    track.pause();
    current = song;
    if (track.hasAttribute("src")) {
      track.removeAttribute("src");
      track.load();
    }
    if (session && "MediaMetadata" in window)
      session.metadata = new MediaMetadata({ title: song.title });
    refresh();
  }
  if (play) changes.dispatchEvent(new Event("play"));
}

export function step(direction: number) {
  select(
    queue[(queue.indexOf(current) + direction + queue.length) % queue.length],
  );
}

export function remove(song: Song) {
  if (library.includes(song)) return;
  const index = queue.indexOf(song);
  if (index < 0) return;
  queue.splice(index, 1);
  if (current === song) select(queue[index % queue.length], !track.paused);
  setupQueue();
  URL.revokeObjectURL(song.url);
}

track.onended = () => {
  current.position = 0;
  if (!track.loop) step(1);
};

export function parseLyrics(source: string): Line[] {
  const lines = source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const timed: Line[] = [];
  for (const line of lines) {
    const stamp = /\[(\d+):([0-5]\d(?:[.:]\d{1,3})?)\]/g;
    const text = line.replace(stamp, "").trim();
    for (const match of line.matchAll(stamp)) {
      const time = Number(match[1]) * 60 + Number(match[2].replace(":", "."));
      if (Number.isFinite(time) && text) timed.push({ time, text });
    }
  }
  return timed.length
    ? timed.sort((a, b) => a.time! - b.time!)
    : lines.map((text) => ({ text }));
}
