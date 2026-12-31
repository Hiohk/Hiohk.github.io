import { onPage } from "./page";
import {
  append,
  changes,
  current,
  library,
  parseLyrics,
  queue,
  remove,
  select,
  track,
} from "./playlist";

const storageKey = "hakliu.favoriteSongs";
let favorites = new Set<string>();
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(ids))
    favorites = new Set(ids.filter((id) => typeof id === "string"));
} catch {
  // A private session can still keep favorites in memory.
}

onPage("#music-space", (signal, from) => {
  const back = document.querySelector<HTMLAnchorElement>("#music-return")!;
  const source = from && new URL(from);
  if (
    source &&
    source.origin === location.origin &&
    source.pathname !== location.pathname
  ) {
    back.href = source.href;
    back.textContent = "← 返回上页";
  }
  const space = document.querySelector<HTMLElement>("#music-space")!;
  const favorite = space.querySelector<HTMLButtonElement>(".favorite")!;
  const views = space.querySelectorAll<HTMLButtonElement>("[data-view]");
  const list = space.querySelector<HTMLOListElement>("#song-list")!;
  const template = space.querySelector<HTMLTemplateElement>("#song-row")!;
  const lyrics = space.querySelector<HTMLElement>("#lyric-lines")!;
  const empty = space.querySelector<HTMLElement>("#music-empty")!;
  const message = space.querySelector<HTMLElement>("#music-message")!;
  const note = space.querySelector<HTMLElement>("#local-note")!;
  const add = space.querySelector<HTMLButtonElement>("#add-songs")!;
  const load = space.querySelector<HTMLButtonElement>("#add-lyrics")!;
  const [audioFile, lyricFile] =
    space.querySelectorAll<HTMLInputElement>('input[type="file"]');
  let view = "queue";
  let active = -1;
  function follow() {
    const lines = current.lyrics;
    if (view !== "lyrics" || !lines || lines[0]?.time === undefined) return;
    const seconds = track.readyState ? track.currentTime : current.position;
    let index = -1;
    while (index + 1 < lines.length && lines[index + 1].time! <= seconds)
      index++;
    if (active === index) return;
    lyrics.children[active]?.removeAttribute("aria-current");
    active = index;
    const line = lyrics.children[index];
    if (!(line instanceof HTMLElement)) return;
    line.setAttribute("aria-current", "true");
    lyrics.scrollTop =
      line.offsetTop - (lyrics.clientHeight - line.offsetHeight) / 2;
  }
  function render() {
    favorite.ariaPressed = String(favorites.has(current.id));
    for (const tab of views)
      tab.ariaPressed = String(tab.dataset.view === view);
    const showLyrics = view === "lyrics";
    list.hidden = add.hidden = showLyrics;
    lyrics.hidden = !showLyrics || !current.lyrics;
    load.hidden = !showLyrics;
    empty.hidden = true;
    note.textContent = showLyrics
      ? "支持 LRC 同步歌词或 TXT 纯文本，仅在当前标签页使用。"
      : "仅本机播放，不上传。刷新后需重新选择。";
    list.replaceChildren();
    lyrics.replaceChildren();
    if (showLyrics) {
      load.textContent = current.lyrics ? "替换歌词" : "导入歌词";
      if (!current.lyrics) {
        empty.textContent = "这首歌还没有歌词。";
        empty.hidden = false;
        return;
      }
      for (const line of current.lyrics) {
        const text = document.createElement("p");
        text.textContent = line.text;
        lyrics.append(text);
      }
      active = -1;
      lyrics.scrollTop = 0;
      follow();
      return;
    }
    list.ariaLabel = view === "stars" ? "收藏" : "播放队列";
    for (const [i, song] of queue.entries()) {
      if (view === "stars" && !favorites.has(song.id)) continue;
      const row = template.content.cloneNode(true) as DocumentFragment;
      const [choose, discard] = row.querySelectorAll("button");
      choose.querySelector("span")!.textContent = String(i + 1).padStart(
        2,
        "0",
      );
      choose.querySelector("strong")!.textContent = song.title;
      choose.querySelector("small")!.textContent = song.style ?? "本机";
      choose.ariaCurrent = String(song === current);
      choose.title = `播放 ${song.title}`;
      choose.onclick = () => {
        select(song);
        list
          .querySelector<HTMLButtonElement>('[aria-current="true"]')
          ?.focus({ preventScroll: true });
      };
      discard.hidden = library.includes(song);
      discard.ariaLabel = `移出队列：${song.title}`;
      discard.onclick = () => {
        remove(song);
        add.focus({ preventScroll: true });
      };
      list.append(row);
    }
    if (!list.childElementCount) {
      empty.hidden = false;
      empty.textContent = favorites.size
        ? "重新添加已收藏的本机文件，即可在这里播放。"
        : "点曲名旁的爱心，收藏当前曲目。";
    }
  }
  for (const tab of views)
    tab.onclick = () => {
      view = tab.dataset.view!;
      message.textContent = "";
      render();
    };
  favorite.onclick = () => {
    if (!favorites.delete(current.id)) favorites.add(current.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...favorites]));
      message.textContent = "";
    } catch {
      message.textContent = "无法写入浏览器存储，收藏仅本次有效。";
    }
    render();
  };
  signal.addEventListener("abort", () => (favorite.onclick = null));
  add.onclick = () => audioFile.click();
  audioFile.onchange = () => {
    const files = Array.from(audioFile.files ?? []);
    if (!files.length) return;
    view = "queue";
    const count = append(files);
    const skipped = files.length - count;
    message.textContent =
      `已添加 ${count} 首。` +
      (skipped ? `跳过 ${skipped} 个重复、空白或非音频文件。` : "");
    audioFile.value = "";
    if (!count) render();
  };
  load.onclick = () => lyricFile.click();
  lyricFile.onchange = async () => {
    const file = lyricFile.files?.[0];
    if (!file) return;
    lyricFile.value = "";
    if (!/\.(lrc|txt)$/i.test(file.name) || file.size > 512 * 1024) {
      message.textContent = "请选择不超过 512 KB 的 LRC 或 TXT 文件。";
      return;
    }
    const song = current;
    try {
      const lines = parseLyrics(await file.text());
      if (signal.aborted) return;
      if (!lines.length || lines.length > 5000) {
        message.textContent = "歌词为空或超过 5000 行，请检查文件。";
        return;
      }
      song.lyrics = lines;
      message.textContent = "";
      render();
    } catch {
      message.textContent = "无法读取歌词，请重新选择 UTF-8 文本。";
    }
  };
  changes.addEventListener(
    "change",
    () => {
      message.textContent = "";
      render();
    },
    { signal },
  );
  track.addEventListener("timeupdate", follow, { signal });
  render();
});
