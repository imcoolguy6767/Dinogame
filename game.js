// =====================================================
// DINO RUN: đi tìm ốc đảo. Toàn bộ hình được tự vẽ bằng code.
// Mục lục: 1.Cấu hình  2.Khởi tạo  3.Âm thanh  4.Menu & xếp hạng
//          5.Điều khiển  6.Thời tiết  7.Cập nhật  8.Vẽ  9.Vòng lặp
// =====================================================

// ========== 1. CẤU HÌNH (muốn chỉnh game thì sửa ở đây) ==========
const API_URL = "https://dino-leaderboard.taquocduy09.workers.dev";

// Vật cản
const GAP_MIN = 450;      // khoảng cách nhỏ nhất (pixel): tăng lên thì thưa hơn
const GAP_RANDOM = 260;   // phần cộng thêm ngẫu nhiên

// Máu, nước và động vật (thanh đầy = 100)
const DMG_CACTUS = 50;    // va xương rồng mất 1/2 máu
const DMG_OTHER = 34;     // va cuộn lá, chim độc mất 1/3 máu
const INV_FRAMES = 60;    // bất tử sau khi va (60 = 1 giây)
const MIN_SPEED = 0.6;    // gần hết máu thì tốc độ còn khoảng 60%
const HEAL = { bird: 15, lizard: 10, camel: 30 }; // máu hồi khi ăn

// Thời tiết
const RAIN_SLOW = 0.75;   // mưa: tốc độ x0.75, nước không giảm
const SNOW_DRAIN = 1.7;   // tuyết: nước tụt nhanh gấp 1.7
const WIND_WEED = 3;      // gió: cuộn lá chạy nhanh thêm
const FOG_ALPHA = 0.55;   // độ mờ sương mù
const NIGHT_LIGHT = 0.65; // đèn sáng tới 65% chiều rộng
const WNAME = { rain: "Mưa", night: "Ban đêm", fog: "Sương mù", wind: "Gió", snow: "Tuyết" };
const WEATHERS = Object.keys(WNAME);

const STAR_COUNT = 120;   // số ngôi sao ban đêm

// ========== 2. KHỞI TẠO ==========
const $ = (id) => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
const oc = document.createElement("canvas"), octx = oc.getContext("2d"); // canvas phụ vẽ bóng đêm
const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

let W, H, groundY;
let diff = +store.get("dino_diff", 1), best = +store.get("oasis_hi", 0);
let state = "menu", paused = false, over = false, ducking = false;
let dino, things, score, water, timer, dropTimer, animalTimer, inv, hp;
let weather, wtimer, wx, parts, msg, msgT;
let scroll = 0, frame = 0;
const stars = Array.from({ length: STAR_COUNT }, () => ({ x: Math.random(), y: rnd(0, 0.65), size: rnd(1, 3), phase: rnd(0, 7) }));

function resize() {
  const s = Math.min(innerWidth / 700, innerHeight / 450), dpr = devicePixelRatio || 1;
  W = innerWidth / s; H = innerHeight / s; groundY = H * 0.78;
  for (const [c, x] of [[canvas, ctx], [oc, octx]]) {
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    x.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
  }
}
function reset() {
  dino = { y: 0, v: 0, jumps: 0 }; // y âm là đang bay
  things = []; parts = []; score = 0; water = 100; hp = 100; inv = 0; over = false;
  timer = 60; dropTimer = 120; animalTimer = rnd(300, 500);
  weather = "clear"; wtimer = rnd(480, 720); wx = { name: "clear", a: 0 };
  msg = ""; msgT = 0;
}
const say = (t) => { msg = t; msgT = 90; };
const wa = (n) => (state === "play" && wx.name === n ? wx.a : 0); // độ mạnh thời tiết, 0 đến 1
const slowF = () => MIN_SPEED + (1 - MIN_SPEED) * Math.max(0, hp) / 100; // ít máu thì chậm
const jumpScale = () => 0.5 + 0.5 * slowF(); // chậm thì nhảy lơ lửng hơn

// ========== 3. ÂM THANH ==========
let audio, muted = false;
function beep(from, to, time, type = "square") {
  if (muted) return;
  try {
    audio ??= new AudioContext(); audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(0.08, t); // âm lượng
    g.gain.exponentialRampToValueAtTime(0.001, t + time);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time);
  } catch (e) {}
}

// ========== 4. MENU & BẢNG XẾP HẠNG ==========
function show(id) {
  document.querySelectorAll(".screen").forEach((el) => el.classList.toggle("hidden", el.id !== id));
}
function menu() {
  state = "menu"; show("s-menu");
  $("btn-resume").classList.toggle("hidden", !paused);
  $("top").textContent = best;
  loadScores();
}
function play(resume) {
  if (!resume) reset();
  paused = false; state = "play"; show(null); beep(500, 900, 0.1);
  document.activeElement.blur();
}
async function loadScores() {
  const ol = $("lb-list");
  try {
    const rows = await (await fetch(API_URL + "/scores")).json();
    ol.textContent = rows.length ? "" : "Chưa có ai";
    rows.slice(0, 5).forEach((r) => {
      const li = document.createElement("li"), sp = document.createElement("span");
      li.textContent = r.name; sp.textContent = r.score; li.appendChild(sp); ol.appendChild(li);
    });
  } catch (e) { ol.textContent = "Không tải được"; }
}
function end() {
  over = true; beep(300, 60, 0.45, "sawtooth");
  const score_ = Math.floor(score), name = $("in-name").value.trim();
  if (score_ > best) { best = score_; store.set("oasis_hi", best); }
  if (name && score_ > 0) fetch(API_URL + "/scores", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, score: score_ })
  }).catch(() => {});
}

// ========== 5. ĐIỀU KHIỂN ==========
function jump() {
  if (over) return reset();
  const js = jumpScale();
  if (dino.jumps === 0) dino.v = -12 * js;
  else if (dino.jumps === 1 && water > 8) { dino.v = -10 * js; if (wa("rain") < 0.5) water -= 8; } // nhảy đôi (trời mưa không tốn nước)
  else return;
  dino.jumps++;
  beep(300 * dino.jumps, 600 * dino.jumps, 0.12);
}
$("in-name").value = store.get("dino_name", "");
$("in-name").oninput = (e) => store.set("dino_name", e.target.value.trim());
$("btn-play").onclick = () => play(false);
$("btn-resume").onclick = () => play(true);
$("btn-mode").onclick = () => show("s-mode");
$("btn-set").onclick = () => show("s-set");
document.querySelectorAll(".back").forEach((b) => (b.onclick = menu));
const modes = document.querySelectorAll(".mode");
modes.forEach((b) => {
  b.classList.toggle("on", +b.dataset.d === diff);
  b.onclick = () => {
    diff = +b.dataset.d; store.set("dino_diff", diff); paused = false;
    modes.forEach((m) => m.classList.toggle("on", m === b));
    menu();
  };
});
addEventListener("keydown", (e) => {
  if (state === "menu") {
    if (e.code === "Enter" && e.target.tagName !== "BUTTON" && !$("s-menu").classList.contains("hidden")) play(false);
    return;
  }
  if (e.code === "KeyM") muted = !muted;
  if (e.code === "Escape" || e.code === "KeyP") { paused = !over; return menu(); }
  if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) jump(); }
  if (e.code === "ArrowDown") { e.preventDefault(); ducking = true; }
});
addEventListener("keyup", (e) => { if (e.code === "ArrowDown") ducking = false; });
addEventListener("resize", resize);
canvas.addEventListener("pointerdown", () => { if (state === "play") jump(); });

// ========== 6. THỜI TIẾT ==========
function weatherTick() {
  if (--wtimer <= 0) {
    if (weather === "clear") { weather = pick(WEATHERS); wtimer = rnd(720, 1320); say(WNAME[weather] + "!"); }
    else { weather = "clear"; wtimer = rnd(360, 600); }
  }
  if (weather !== "clear") wx.name = weather;
  wx.a += ((weather !== "clear" ? 1 : 0) - wx.a) * 0.04; // chuyển mượt
  if (weather === "clear" && wx.a < 0.01) { wx.a = 0; wx.name = "clear"; }
  if ((wx.name === "rain" || wx.name === "snow") && wx.a > 0.05) {
    for (let i = 0; i < 3; i++) if (Math.random() < wx.a) parts.push(wx.name === "rain"
      ? { k: "rain", x: rnd(0, W + 80), y: -12, v: rnd(9, 13) }
      : { k: "snow", x: rnd(0, W + 40), y: -6, v: rnd(1.2, 2.8), s: rnd(0, 6) });
  }
  parts.forEach((p) => { p.y += p.v; p.x -= p.k === "rain" ? 3 : 0.8 + Math.sin((p.y + p.s * 40) / 25) * 0.6; });
  parts = parts.filter((p) => p.y < H + 10);
}

// ========== 7. CẬP NHẬT ==========
function spawnAnimal() {
  const r = Math.random();
  const a = r < 0.4 ? { k: "bird", w: 28, h: 16, up: pick([20, 50, 90]), sp: 1.25 }
    : r < 0.7 ? { k: "lizard", w: 28, h: 12, up: 0, sp: 0.9 }
    : { k: "camel", w: 64, h: 52, up: 0, sp: 0.75 };
  things.push({ ...a, type: "animal", heal: HEAL[a.k], x: W });
}
function spawnObstacle(speed) {
  const pool = score > 100 ? ["cactus", "weed", "bird"] : ["cactus", "weed"];
  if (wa("wind") > 0.5) pool.push("weed", "weed");
  const type = pick(pool);
  // chạy chậm thì giảm số cây trong chùm để vẫn nhảy qua được
  const airDist = speed * 0.85 * 30 / jumpScale();
  const maxN = Math.max(1, Math.min(3, Math.floor((airDist * 0.9 - 24) / 28)));
  const count = type === "cactus" ? Math.floor(Math.random() * maxN) + 1 : 1;
  things.push({
    type, count, x: W,
    up: type === "bird" ? pick([10, 36, 80]) : 0,
    w: type === "cactus" ? 28 * count : 38,
    h: type === "cactus" ? 52 : type === "weed" ? 34 : 24,
    hid: type !== "bird" && wa("snow") > 0.5 && Math.random() < 0.45 // tuyết che vật cản
  });
}
// xử lý khi khủng long chạm một vật; trả về true nếu vật đó biến mất
function touch(o) {
  if (o.type === "drop") { water = Math.min(100, water + 22); beep(700, 1400, 0.15, "sine"); return true; }
  if (o.type === "animal") {
    hp = Math.min(100, hp + o.heal); say("+" + o.heal + " máu!"); beep(500, 1100, 0.18, "triangle"); return true;
  }
  if (inv > 0) return false;
  const dmg = o.type === "cactus" ? DMG_CACTUS : DMG_OTHER;
  hp -= dmg; inv = INV_FRAMES; say("-" + dmg + " máu!"); beep(220, 80, 0.25, "sawtooth");
  return true;
}
function update() {
  weatherTick();
  const speed = Math.min(5 + score / 250, 12) * diff * slowF() * (1 - (1 - RAIN_SLOW) * wa("rain"));
  frame++; scroll += speed; score += 0.15;
  water -= 0.09 * diff * (1 - wa("rain")) * (1 + (SNOW_DRAIN - 1) * wa("snow"));
  inv = Math.max(0, inv - 1); msgT = Math.max(0, msgT - 1);

  const js = jumpScale();
  dino.v += (ducking && dino.y < 0 ? 1.8 : 0.6) * js * js;
  dino.y += dino.v;
  if (dino.y >= 0) { dino.y = 0; dino.v = 0; dino.jumps = 0; }

  if (--timer <= 0) { spawnObstacle(speed); timer = (GAP_MIN + Math.random() * GAP_RANDOM) / speed; }
  if (--dropTimer <= 0) {
    things.push({ type: "drop", x: W, up: rnd(20, 130), w: 18, h: 24 });
    dropTimer = rnd(110, 190);
  }
  if (--animalTimer <= 0) {
    if (things.some((t) => t.x > W - 220)) animalTimer = 30; // chờ cho thoáng
    else { spawnAnimal(); animalTimer = rnd(420, 840); }
  }

  const h = ducking && dino.y === 0 ? 30 : 48, bottom = groundY + dino.y;
  things = things.filter((o) => {
    o.x -= speed * (o.sp || 1) + (o.type === "weed" ? 1.5 + WIND_WEED * wa("wind") : 0);
    const top = groundY - o.up - o.h;
    const hit = 86 < o.x + o.w - 4 && 118 > o.x + 4 && bottom - h < top + o.h - 4 && bottom > top + 4;
    if (hit && touch(o)) return false;
    return o.x + o.w > 0;
  });
  if ((hp <= 0 || water <= 0) && !over) end();
}

// ========== 8. VẼ ==========
const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const DINO = [
  "........GGGGG.", ".......GGWKGGG", ".......GGGGGGG", ".......GGGGG..", "O......GGGGGG.",
  "GO....OGGG....", "GG..OGGGYYG...", "GGGOGGGGYY....", ".GGGGGGGYY....", "..GGGGGGY.....", "...GGGGG......"
];
const COLORS = { G: "#3f9b45", O: "#f08a24", Y: "#d9e27a", W: "#fff", K: "#132" };

function drawDino(x, ground) {
  if (inv > 0 && Math.floor(frame / 4) % 2) return; // nhấp nháy khi bất tử
  const squash = ducking && dino.y === 0 ? 0.62 : 1, p = 3.4;
  const top = ground + dino.y - 48 * squash;
  DINO.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== ".") box(COLORS[c], x + i * p, top + j * p * squash, p + 0.3, p * squash + 0.3);
  }));
  const step = dino.y === 0 && !over && Math.floor(frame / 6) % 2;
  box("#2f7d32", x + 12, top + 37 * squash, 6, (step ? 6 : 11) * squash);
  box("#2f7d32", x + 25, top + 37 * squash, 6, (step ? 11 : 6) * squash);
}
function cactus(x, y, k) {
  [[10, -52, 9, 52], [0, -38, 6, 18], [0, -25, 12, 6], [22, -46, 6, 20], [16, -31, 12, 6]]
    .forEach(([a, b, w, h]) => box("#3c7a35", x + a * k, y + b * k, w * k, h * k));
}
function drawAnimal(o) {
  const y = groundY - o.up - o.h, x = o.x;
  if (o.k === "bird") { // chim ăn được màu nâu đỏ, chim độc màu tím
    box("#c0622e", x, y + 4, 24, 9); box("#c0622e", x + 20, y + 1, 8, 8); box("#f5c518", x + 27, y + 4, 4, 3);
    box("#e08a50", x + 6, frame % 24 < 12 ? y - 3 : y + 11, 11, 7);
  } else if (o.k === "lizard") {
    box("#8aa332", x, y + 3, 22, 8); box("#8aa332", x + 20, y, 8, 9); box("#8aa332", x - 7, y + 7, 9, 3);
    box("#6d8226", x + 4, y + 10, 4, 2); box("#6d8226", x + 14, y + 10, 4, 2);
  } else {
    const lg = Math.floor(frame / 10) % 2;
    box("#c89a5b", x + 6, y + 18, 46, 20); box("#c89a5b", x + 14, y + 8, 10, 12); box("#c89a5b", x + 30, y + 8, 10, 12);
    box("#c89a5b", x + 46, y + 2, 7, 22); box("#c89a5b", x + 48, y, 15, 8);
    box("#a87a3f", x + 10, y + 36, 7, 16 - lg * 3); box("#a87a3f", x + 40, y + 36, 7, 13 + lg * 3);
    box("#a87a3f", x, y + 20, 8, 4);
  }
  ctx.fillStyle = "#2ecc40"; ctx.font = "bold 18px monospace"; ctx.textAlign = "center"; // dấu + báo ăn được
  ctx.fillText("+", x + o.w / 2, y - 6);
}
function drawBase(o) {
  const y = groundY - o.up - o.h;
  if (o.type === "animal") return drawAnimal(o);
  if (o.type === "cactus") {
    for (let i = 0; i < o.count; i++) cactus(o.x + i * 28, groundY, 1);
  } else if (o.type === "bird") {
    box("#6b4a7a", o.x, y + 10, 38, 8); box("#f08a24", o.x - 6, y + 12, 7, 4);
    box("#6b4a7a", o.x + 14, y + (frame % 24 < 12 ? 0 : 14), 12, 12);
  } else if (o.type === "weed") {
    ctx.strokeStyle = "#8a5a24"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(o.x + 19, y + 17, 18, 8, i * 0.8 - scroll / 25, 0, 7); ctx.stroke(); }
  } else { // giọt nước
    ctx.fillStyle = "#1e88e5"; ctx.beginPath(); ctx.moveTo(o.x + 9, y); ctx.lineTo(o.x + 17, y + 14);
    ctx.arc(o.x + 9, y + 15, 8.5, 0, Math.PI); ctx.fill();
  }
}
function drawThing(o) {
  drawBase(o);
  if (o.hid) { // gò tuyết che vật cản
    ctx.fillStyle = "#f2f7fb"; ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, groundY, o.w * 0.8, o.h * 0.85, 0, Math.PI, 0); ctx.fill();
  }
}
function drawStars() {
  const t = performance.now() / 1000;
  stars.forEach((st) => {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + st.phase);
    box("#fff", st.x * W, st.y * H, st.size, st.size);
  });
  for (let i = 0; i < 3; i++) { // sao băng
    const time = t + i * 1.3, k = (time % 4) / 0.9;
    if (k > 1) continue;
    const turn = Math.floor(time / 4);
    const x = W * (0.35 + ((turn * 0.37 + i * 0.29) % 0.65)) - k * 260, y = H * (0.05 + i * 0.09) + k * 130;
    for (let j = 0; j < 14; j++) {
      ctx.globalAlpha = (1 - j / 14) * (1 - k * k);
      box("#fff6c8", x + j * 5, y - j * 2.5, 4, 3);
    }
  }
  ctx.globalAlpha = 1;
}
function drawBackground(night) {
  box(night ? "#16204a" : "#8fd0ee", 0, 0, W, H);
  if (night) drawStars();
  ctx.fillStyle = night ? "#f4f1d0" : "#ffd34d"; ctx.beginPath(); ctx.arc(W * 0.25, H * 0.3, 20, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) { // mây
    const x = ((i * 290 - scroll * 0.15) % (W + 200) + W + 200) % (W + 200) - 100, y = 40 + (i % 3) * 50;
    box(night ? "#39446f" : "#fff", x, y, 80, 16); box(night ? "#39446f" : "#fff", x + 18, y - 12, 38, 14);
  }
  for (let x = 0; x < W; x += 8) { // đồi cát
    const t = groundY - 35 - 18 * Math.sin((x + scroll * 0.3) / 90);
    box(night ? "#4d4266" : "#e8b86d", x, t, 9, groundY - t);
  }
  box(night ? "#6b5740" : "#f4cc85", 0, groundY, W, H - groundY);
  for (let i = 0; i < 30; i++) box("#a9763c", ((i * 97 - scroll) % W + W) % W, groundY + 8 + (i * 37) % 70, 5, 3);
  if (wa("snow") > 0) {
    ctx.globalAlpha = 0.88 * wa("snow"); box("#f2f7fb", 0, groundY - 56, W, H - groundY + 56); ctx.globalAlpha = 1;
  }
}
function drawWeather() {
  if (wa("rain") > 0) box("rgba(40,60,110," + 0.16 * wa("rain") + ")", 0, 0, W, H);
  parts.forEach((p) => {
    if (p.k === "snow") return box("#fff", p.x, p.y, 3, 3);
    ctx.strokeStyle = "rgba(70,110,190,0.75)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 12); ctx.stroke();
  });
  if (wa("fog") > 0) box("rgba(226,230,234," + FOG_ALPHA * wa("fog") + ")", 0, 0, W, H);
  if (wa("night") > 0) drawNight();
}
// phủ đen màn hình, khoét hình nón sáng trước mặt khủng long
function drawNight() {
  octx.globalCompositeOperation = "source-over"; octx.clearRect(0, 0, W, H);
  octx.fillStyle = "rgba(0,0,6,0.97)"; octx.fillRect(0, 0, W, H);
  octx.globalCompositeOperation = "destination-out";
  const x0 = 110, oy = groundY - 26 + dino.y * 0.6, x1 = W * NIGHT_LIGHT;
  const g = octx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.7, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0)");
  octx.fillStyle = g; octx.beginPath();
  octx.moveTo(x0, oy - 4); octx.lineTo(x1, oy - 150); octx.lineTo(x1, oy + 90); octx.lineTo(x0, oy + 8);
  octx.closePath(); octx.fill();
  const r = octx.createRadialGradient(90, oy, 6, 90, oy, 75);
  r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(1, "rgba(0,0,0,0)");
  octx.fillStyle = r; octx.fillRect(0, 0, 170, H);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = wx.a;
  ctx.drawImage(oc, 0, 0); ctx.restore();
}
function drawBar(label, value, color, y, ink) {
  box("#3a2008", 16, y, 164, 18); box(color, 18, y + 2, Math.max(0, value) * 1.6, 14);
  ctx.fillStyle = ink; ctx.fillText(label, 188, y + 15);
}
function drawHUD(night) {
  ctx.font = "bold 18px monospace"; ctx.textAlign = "left";
  const ink = night ? "#fff" : "#4a2c0c";
  drawBar("Máu", hp, "#e53935", 16, ink);
  drawBar("Nước", water, "#1e88e5", 40, ink);
  ctx.fillStyle = ink;
  if (wx.a > 0.05 && WNAME[wx.name]) ctx.fillText(WNAME[wx.name], 16, 80);
  if (msgT > 0) { ctx.globalAlpha = Math.min(1, msgT / 30); ctx.fillText(msg, 16, 102); ctx.globalAlpha = 1; }
  ctx.textAlign = "right"; ctx.fillText("Kỷ lục " + best + "   Điểm " + Math.floor(score), W - 16, 31);
  if (over) {
    ctx.textAlign = "center"; ctx.font = "bold 30px monospace";
    ctx.fillText(hp <= 0 ? "HẾT MÁU!" : "HẾT NƯỚC!", W / 2, H * 0.35);
    ctx.font = "16px monospace"; ctx.fillText("Space: chơi lại   Esc: menu", W / 2, H * 0.35 + 30);
  }
}
function draw() {
  const night = wa("night") > 0.3;
  drawBackground(night);
  if (state === "menu") { cactus(W * 0.04, groundY, 2); cactus(W * 0.93, groundY, 1.6); return drawDino(W * 0.15, groundY + 8); }
  things.forEach(drawThing);
  drawDino(72, groundY);
  drawWeather();
  drawHUD(night);
}

// ========== 9. VÒNG LẶP ==========
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  acc += Math.min(now - last, 100); last = now;
  for (; acc >= 1000 / 60; acc -= 1000 / 60) { // tốc độ như nhau trên mọi màn hình
    if (state === "menu") scroll += 0.5; else if (!over) update();
  }
  draw();
}
resize(); reset(); menu(); requestAnimationFrame(loop);