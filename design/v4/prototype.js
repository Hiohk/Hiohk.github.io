const img = (name, cls = "") =>
  '<img class="' +
  cls +
  '" src="../../public/images/' +
  name +
  '.webp" alt="">';
const links = ["home", "work", "writing", "life", "mail", "about"],
  labels = ["首页", "作品", "文章", "生活碎片", "留言簿", "关于我"];
const projects = ["Waveform", "Kinetic", "CityMap", "Forma"],
  descs = ["在线音频编辑器", "运动装备商城", "城市探索地图", "建筑影像档案"],
  stacks = [
    "React · TypeScript · Web Audio",
    "Next.js · TypeScript · Tailwind CSS",
    "React · TypeScript · Mapbox GL",
    "React · TypeScript · Three.js",
  ];
const notes = [
  ["用 Three.js 搭建失重画廊", "Three.js · WebGL", "2025.01.06"],
  ["在浏览器中绘制音频波形", "Web Audio · Canvas", "2024.12.20"],
  ["区分一次点击和一次拖动", "Pointer Events · 交互", "2024.08.22"],
  ["返回时，回到刚才那一页", "History API · 导航", "2024.06.12"],
];
const photos = ["life-coast", "life-0", "life-1", "life-2", "life-dusk"],
  names = [
    "海边的慢车",
    "等电车经过",
    "午后的光",
    "街角咖啡馆",
    "山那边的晚霞",
  ];
const header =
  '<header><a class="logo" href="#home"><svg viewBox="0 0 80 40" fill="currentColor"><path d="M0 39 21 1h14L27 15h15L50 1h14L43 39H29l8-14H22l-8 14ZM49 39l13-23h14l-7 12h11l-6 11Z"/></svg>Hakliu</a><div class="tools"></div><button id="theme" aria-label="切换主题"><svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.7"><path d="M20.5 14A9 9 0 1 1 10 3.5 7.5 7.5 0 0 0 20.5 14Z"/></svg></button><button id="menu" aria-controls="dock" aria-expanded="false" aria-label="切换导航" aria-keyshortcuts="Meta+k Control+k"><svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><rect x="2" y="2" width="7" height="7" rx="2"/><rect x="11" y="2" width="7" height="7" rx="2"/><rect x="2" y="11" width="7" height="7" rx="2"/><rect x="11" y="11" width="7" height="7" rx="2"/></svg><span>菜单</span></button></header>';
const dock =
  '<div class="launcher"><button class="handle" aria-label="打开导航" aria-controls="dock" aria-expanded="false"></button><nav id="dock" aria-label="全站导航" inert>' +
  links
    .map(
      (s, i) =>
        '<a href="#' +
        s +
        '"><i>' +
        (i === 0
          ? '<svg viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#236afa"/><path fill="white" d="M6 19 20 7l14 12-3 3-1-1v11h-7v-9h-6v9h-7V21l-1 1Z"/></svg>'
          : img(i === 5 ? "avatar" : "orbit-" + (i - 1))) +
        "</i><span>" +
        labels[i] +
        "</span></a>",
    )
    .join("") +
  '<button aria-label="收起导航">⌄</button></nav></div>';
const scene =
  '<div class="scene">' +
  ["avatar", "orbit-0", "orbit-1", "orbit-2", "orbit-3"]
    .map(
      (n, i) =>
        '<a href="#' +
        links[i || 5] +
        '" aria-label="' +
        labels[i || 5] +
        '">' +
        img(n) +
        "<b>" +
        labels[i || 5] +
        "</b></a>",
    )
    .join("") +
  "</div>";
const row = (n, i) =>
  '<a class="row" href="#read' +
  i +
  '"><small>' +
  n[1] +
  "</small><h3>" +
  n[0] +
  "</h3><time>" +
  n[2] +
  "</time><span>↗</span></a>";
const project = (i) =>
  '<a class="product p' +
  i +
  '" href="#case' +
  i +
  '">' +
  img(projects[i].toLowerCase() + "-object") +
  "<div><h3>" +
  projects[i] +
  "</h3><p>" +
  descs[i] +
  "</p><span>查看项目 ›</span></div></a>";
const foot =
  '<footer><a href="#home">© Hakliu</a><a href="#mail">写张明信片 ↗</a><a href="#stats">网站足迹</a><a href="#about">关于我</a></footer>';
const notebook = '<div class="mini">' + img("orbit-1") + "</div>";
function home() {
  return (
    '<div class="hero"><div class="hello"><h1>有些瞬间，<br><em>值得慢放<span>。</span></em></h1><p>比如松手后，按钮轻轻弹回的那一下。<br>还有海边，电车驶过的那几秒。</p><div class="actions"><a class="primary" href="#work">查看作品</a><a href="#about">查看履历 ›</a></div></div>' +
    scene +
    '<button class="scroll">↓　向下探索</button></div><main><section id="works"><div class="head"><h2>精选作品<span>。</span></h2><a href="#work">全部作品 ›</a></div><div class="products">' +
    [0, 1, 2].map(project).join("") +
    '</div></section><section class="journal">' +
    notebook +
    '<div><div class="head"><h2>技术手记</h2><a href="#writing">全部文章 ›</a></div>' +
    notes.slice(0, 3).map(row).join("") +
    '</div></section></main><a class="photohero" href="#space">' +
    img("life-coast") +
    '<div><h2>生活碎片</h2><p>去空间画廊看看 ›</p></div></a><section class="end"><h2>很高兴认识你<span>。</span></h2><p>我是 Hakliu，喜欢交互设计与摄影的前端开发工程师。</p><div class="actions"><a class="primary" href="#about">我的履历</a><a href="https://github.com/Hiohk">GitHub ↗</a></div></section>'
  );
}
const questions = [
  "缩放时间轴时，怎样让指针始终对准同一个鼓点？",
  "挑选配色和尺码时，能不能一直看见鞋子？",
  "快速拖动地图时，如何让地点列表跟上手势？",
  "从一张照片退回，如何回到刚才的阅读位置？",
];
let selectedWork = 0;
function work() {
  return `<main class="collection"><div class="head"><h1>精选作品</h1><small>04 个示例项目</small></div><div class="catalog">
<div class="chooser">${projects.map((name, i) => `<button data-item="${i}" aria-pressed="${i === selectedWork}"><small>0${i + 1}</small><strong>${name}</strong><span>↗</span></button>`).join("")}</div>
<div class="show"></div></div></main>`;
}
function selectWork(i) {
  selectedWork = i;
  document
    .querySelectorAll("[data-item]")
    .forEach((b, k) => b.setAttribute("aria-pressed", String(i === k)));
  $(".show").innerHTML =
    `<a href="#case${i}">${img(projects[i].toLowerCase() + "-object")}<div><h3>${descs[i]}</h3><p>${questions[i]}</p><span>查看项目 ↗</span></div></a>`;
}
function detail(i) {
  return (
    '<main><a href="#work">‹　所有作品</a><div class="head"><h1>' +
    projects[i] +
    "</h1><p>" +
    descs[i] +
    '</p></div><div class="brief"><div><small>设计问题</small><h3>' +
    questions[i] +
    "</h3></div><small>" +
    stacks[i] +
    '</small></div><div class="screen p' +
    i +
    '">' +
    img(projects[i].toLowerCase()) +
    '</div><section class="story"><div><small>下一步</small><h3>' +
    ["试听与定位", "切换规格", "移动视口", "返回相册"][i] +
    "</h3></div><div><h2>交互设计</h2><p>" +
    [
      "在同一条时间线上完成多轨音频的录制、剪辑与试听。缩放时保留指针下的时间点，方便精确移动选区。",
      "从选择配色到确认尺码，始终保留商品预览。",
      "让地点列表跟随地图范围更新。",
      "为不同画幅预留空间，切换时保留阅读位置。",
    ][i] +
    '</p></div></section><a class="next" href="#case' +
    ((i + 1) % 4) +
    '">下一个项目　' +
    projects[(i + 1) % 4] +
    " →</a></main>"
  );
}
const diagram =
  '<svg viewBox="0 0 380 245" fill="none" stroke="currentColor" stroke-width="1.6"><g transform="rotate(-19 190 123)"><ellipse cx="190" cy="123" rx="176" ry="70"/><ellipse cx="190" cy="123" rx="176" ry="70" stroke-dasharray="4 5" transform="rotate(39 190 123)"/><path d="M10 123h360M190 15v216" stroke-dasharray="3 6"/><path d="M140 94l50-28 50 28v57l-50 28-50-28z M140 94l50 28 50-28m-50 28v57" fill="#abbfff55"/><circle cx="14" cy="123" r="7" fill="currentColor"/><circle cx="366" cy="123" r="7" fill="currentColor"/></g></svg>';
function writing() {
  return (
    '<main><div class="head"><h1>技术手记</h1><small>写下那些让我反复调试的细节。</small></div><div class="book"><div><small>01　／　Three.js · WebGL</small>' +
    diagram +
    "<a href='#read0'><h3>用 Three.js 搭建失重画廊 ↗</h3></a></div><div><h3>目录</h3>" +
    notes.map(row).join("") +
    "</div></div></main>"
  );
}
function read(i) {
  return (
    '<main class="reading"><aside><a href="#writing">‹　技术手记</a>' +
    notes
      .map(
        ([title], k) =>
          '<a href="#read' +
          k +
          '" class="' +
          (i === k ? "active" : "") +
          '">' +
          title +
          "</a>",
      )
      .join("") +
    "</aside><article><h1>" +
    notes[i][0] +
    "</h1><small>" +
    notes[i][2] +
    "　 /　 " +
    notes[i][1] +
    "</small><p>" +
    [
      "物件停下之后，还要保留多少晃动？从一条椭圆轨道开始，看看首页的相机、信封和笔记本怎样在人物前后穿行。",
      "一段三分钟的音频要塞进一千像素的时间轴。怎样让一次短促的鼓点在缩放时仍然清晰可见？",
      "手指离开玻璃时总会挪动一点。一个小小的距离阈值，可以让相册少打开许多张意外的照片。",
      "从目录第二页进入一篇文章，再按返回键。读者期待看见的，当然还是刚才那一页。",
    ][i] +
    "</p>" +
    (i
      ? "<h3>" +
        ["", "一个像素能装多少声音", "按下时先不决定", "两种动作"][i] +
        "</h3><p>" +
        [
          "",
          "以 48 kHz 的单声道音频为例，三分钟有 864 万个采样点。如果只取每组的第一个值，鼓点很可能刚好落在两个被选中的点之间。",
          "记住起点和指针编号。不要在按下时打开详情，因为访客可能只是想把这一张滑过去。",
          "翻页是在同一份目录里浏览，打开文章则是进入新内容。前者可以替换当前地址，后者保留普通链接，让浏览器记住来路。",
        ][i] +
        "</p>"
      : "<figure>" +
        diagram +
        "</figure><h3>先画一条轨道</h3><p>在首页拖动相机，留意它从左下方移向右上方的过程。它会先靠近人物，短暂消失在身后，再从肩膀旁边出现。这个短暂的遮挡，比一直旋转更能说明空间的深度。</p>") +
    '<a class="next" href="#read' +
    ((i + 1) % 4) +
    '">下一篇　' +
    notes[(i + 1) % 4][0] +
    " ›</a></article></main>"
  );
}
let photo = 0;
function life(space) {
  return (
    '<main><div class="head"><h1>生活碎片</h1><div class="modes"><a href="#life" class="' +
    (!space ? "on" : "") +
    '">胶片</a><a href="#space" class="' +
    (space ? "on" : "") +
    '">空间画廊</a></div></div><div class="' +
    (space ? "space" : "film") +
    '"><button class="full">' +
    img(photos[photo]) +
    '</button><div class="caption"><h3>' +
    names[photo] +
    "</h3><small class='place'>" +
    [
      "镰仓 · 江之电　2024.02.17",
      "镰仓高校前　2024.02.17",
      "京都　2023.11.12",
      "京都　2023.11.08",
      "山里　2023.10.03",
    ][photo] +
    "</small><small>0" +
    (photo + 1) +
    ' / 05</small><button data-photo="' +
    ((photo + 4) % 5) +
    '">←</button><button data-photo="' +
    ((photo + 1) % 5) +
    '">→</button></div>' +
    (space
      ? '<div class="rear">' + img(photos[(photo + 1) % 5]) + "</div>"
      : '<div class="strip">' +
        photos
          .map(
            (n, i) => '<button data-photo="' + i + '">' + img(n) + "</button>",
          )
          .join("") +
        "</div>") +
    "</div><dialog><button>×</button>" +
    img(photos[photo]) +
    "</dialog></main>"
  );
}
function mail() {
  return (
    '<main class="split"><div><h1>寄一张明信片</h1><p>今天，有什么瞬间让你停下了脚步？</p><label>署名<input placeholder="匿名"></label><label>明信片<textarea maxlength="200" placeholder="想说点什么？"></textarea></label><button class="primary" id="preview">预览明信片</button></div><div class="post">' +
    img("orbit-3") +
    '<div><b>TO　HAKLIU</b><i class="stamp">' +
    img("life-coast") +
    "</i>" +
    "<p>海边的慢车，让我想起了第一次去镰仓的夏天。</p><small>林　·　示例留言</small></div></div></main>"
  );
}
function about() {
  return (
    '<main class="split"><div class="portrait">' +
    img("avatar") +
    '</div><div><h1>Hakliu<span>.</span></h1><p>我做前端开发，喜欢琢磨手指松开后，画面该怎么停下来。离开屏幕的时候，我常带着相机出门。</p><div class="actions"><a class="primary" href="https://github.com/Hiohk">GitHub ↗</a><a href="#mail">写张明信片 ›</a></div><h3>履历　<small>示例</small></h3><p><small>2023.07 — 至今</small><br>前端开发工程师 · 独立产品与交互实现</p><p><small>2021.09 — 2023.06</small><br>前端开发工程师 · Web 应用与工程化</p><h3>技术手记</h3><p><a href="#read0">Three.js 与 WebGL ↗</a>　<a href="#read1">Canvas ↗</a></p></div></main>'
  );
}
function stats() {
  return (
    '<main><div class="head"><h1>网站足迹</h1><small>近 14 天 · 示例数据</small></div><section class="stats">' +
    ["作品浏览", "履历查看", "GitHub 点击"]
      .map((n, i) => "<div>" + n + "<h2>" + [328, 146, 78][i] + "</h2></div>")
      .join("") +
    '</section><div class="bars">' +
    [28, 44, 32, 58, 81, 62, 71, 49, 45, 64, 88, 76, 96, 82]
      .map((v) => '<i style="height:' + v + '%"></i>')
      .join("") +
    '</div><div class="dates"><small>14 天前</small><small>作品浏览次数</small><small>今天</small></div></main>'
  );
}
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
document.documentElement.classList.toggle("dark", params.has("dark"));
function render() {
  const route = location.hash.slice(1) || "home";
  const page = route.replace(/\d/g, "");
  document.body.className = page === "stats" ? "footprint" : page;
  document.body.innerHTML =
    header +
    (
      {
        home,
        work,
        writing,
        life: () => life(false),
        space: () => life(true),
        mail,
        about,
        stats,
        read: () => read(+route.at(-1)),
        case: () => detail(+route.at(-1)),
      }[page] || home
    )() +
    foot +
    dock;
  installMotion();
  if (page === "work") {
    selectWork(selectedWork);
    document.querySelectorAll("[data-item]").forEach((button, i) => {
      button.onclick = () => {
        if (i === selectedWork) location.hash = "case" + i;
        else selectWork(i);
      };
      button.onmouseenter = () => {
        if (matchMedia("(hover:hover)").matches && selectedWork !== i)
          selectWork(i);
      };
    });
  }
  if (page === "life")
    document.querySelectorAll(".strip button").forEach((b, i) => {
      b.ariaLabel = names[i];
      b.setAttribute("aria-pressed", String(photo === i));
    });
  if ($(".full")) $(".full").ariaLabel = "放大" + names[photo];
  $("#theme").onclick = () => {
    const change = () => document.documentElement.classList.toggle("dark");
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      document.startViewTransition(change);
    else change();
  };
  mountNavigation(page, route);
  if ($(".scroll"))
    $(".scroll").onclick = () =>
      $("#works").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
  if ($("#preview"))
    $("#preview").onclick = () => {
      $(".post p").textContent = $("textarea").value || "期待你的来信。";
      $(".post small").textContent =
        ($("input").value || "匿名") + "　·　本地预览";
      $(".post").scrollIntoView({ block: "center" });
    };
  document.querySelectorAll("[data-photo]").forEach(
    (b) =>
      (b.onclick = () => {
        photo = Number(b.dataset.photo);
        render();
      }),
  );
  if ($(".full")) {
    $(".full").onclick = () => $("dialog").showModal();
    $("dialog").onclick = () => $("dialog").close();
  }
}
window.onhashchange = () => {
  render();
  scrollTo(0, 0);
};
render();
