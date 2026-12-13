// DINO RUN: đi tìm ốc đảo. Toàn bộ hình được tự vẽ bằng code.
const API_URL = "https://dino-leaderboard.taquocduy09.workers.dev";
const canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
// ----- CHỈNH KHOẢNG CÁCH VẬT CẢN (đơn vị: pixel) -----
const GAP_MIN = 450;    // khoảng cách nhỏ nhất: tăng lên thì thưa hơn
const GAP_RANDOM = 260; // phần cộng thêm ngẫu nhiên, từ 0 đến số này
let W, H, groundY;
let diff = +store.get("dino_diff", 1), best = +store.get("oasis_hi", 0);
let state = "menu", paused = false, over = false, ducking = false;
let dino, things, score, water, timer, dropTimer, scroll = 0, frame = 0;

// ----- ÂM THANH (tạo bằng code, không cần file) -----
let audio, muted = false;
// beep(cao độ đầu, cao độ cuối, số giây, kiểu tiếng)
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
function resize() {
  const s = Math.min(innerWidth / 700, innerHeight / 450), dpr = devicePixelRatio || 1;
  W = innerWidth / s; H = innerHeight / s; groundY = H * 0.78;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
}
addEventListener("resize", resize);

function reset() {
  dino = { y: 0, v: 0, jumps: 0 }; // y = độ cao so với mặt đất (số âm là đang bay)
  things = []; score = 0; water = 100; timer = 60; dropTimer = 120; over = false;
}

// ----- Menu -----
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
$("in-name").value = store.get("dino_name", "");
$("in-name").oninput = (e) => store.set("dino_name", e.target.value.trim());
$("btn-play").onclick = () => play(false);
$("btn-resume").onclick = () => play(true);
$("btn-mode").onclick = () => show("s-mode");
$("btn-set").onclick = () => show("s-set");
document.querySelectorAll(".back").forEach((b) => (b.onclick = menu));
document.querySelectorAll(".mode").forEach((b) => {
  b.classList.toggle("on", +b.dataset.d === diff);
  b.onclick = () => {
    diff = +b.dataset.d; store.set("dino_diff", diff); paused = false;
    document.querySelectorAll(".mode").forEach((m) => m.classList.toggle("on", m === b));
    menu();
  };
});

// ----- Bảng xếp hạng -----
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
  const s = Math.floor(score), name = $("in-name").value.trim();
  if (s > best) { best = s; store.set("oasis_hi", s); }
  if (name && s > 0) fetch(API_URL + "/scores", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, score: s })
  }).catch(() => {});
}

// ----- Điều khiển -----
function jump() {
  if (over) return reset();
  if (dino.jumps === 0) dino.v = -12;
  else if (dino.jumps === 1 && water > 8) { dino.v = -10; water -= 8; } // nhảy đôi
  else return;
  dino.jumps++;
  beep(300 * dino.jumps, 600 * dino.jumps, 0.12);
}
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
canvas.addEventListener("pointerdown", () => { if (state === "play") jump(); });

// ----- Cập nhật -----
function update() {
  const speed = Math.min(5 + score / 250, 12) * diff;
  frame++; scroll += speed; score += 0.15; water -= 0.09 * diff;
  dino.v += ducking && dino.y < 0 ? 1.8 : 0.6;
  dino.y += dino.v;
  if (dino.y >= 0) { dino.y = 0; dino.v = 0; dino.jumps = 0; }
  if (--timer <= 0) {
    const type = ["cactus", "weed", "bird"][Math.floor(Math.random() * (score > 100 ? 3 : 2))];
    const up = type === "bird" ? [10, 36, 80][Math.floor(Math.random() * 3)] : 0;
    const count = type === "cactus" ? Math.floor(Math.random() * 3) + 1 : 1; // chùm 1 đến 3 cây
    things.push({ type, count, x: W, up, w: type === "cactus" ? 28 * count : 38, h: type === "cactus" ? 52 : type === "weed" ? 34 : 24 });
    timer = (GAP_MIN + Math.random() * GAP_RANDOM) / speed;
  }
  if (--dropTimer <= 0) {
    things.push({ type: "drop", x: W, up: 20 + Math.random() * 110, w: 18, h: 24 });
    dropTimer = 110 + Math.random() * 80;
  }
  const h = ducking && dino.y === 0 ? 30 : 48, bottom = groundY + dino.y;
  things = things.filter((o) => {
    o.x -= speed + (o.type === "weed" ? 1.5 : 0);
    const top = groundY - o.up - o.h;
    const hit = 86 < o.x + o.w - 4 && 118 > o.x + 4 && bottom - h < top + o.h - 4 && bottom > top + 4;
    if (hit && o.type === "drop") { water = Math.min(100, water + 22); beep(700, 1400, 0.15, "sine"); return false; }
    if (hit) end();
    return o.x + o.w > 0;
  });
  if (water <= 0 && !over) end();
}

// ----- Vẽ -----
const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const DINO = [
  "........GGGGG.", ".......GGWKGGG", ".......GGGGGGG", ".......GGGGG..", "O......GGGGGG.",
  "GO....OGGG....", "GG..OGGGYYG...", "GGGOGGGGYY....", ".GGGGGGGYY....", "..GGGGGGY.....", "...GGGGG......"
];
const COLORS = { G: "#3f9b45", O: "#f08a24", Y: "#d9e27a", W: "#fff", K: "#132" };
function drawDino(x, ground) {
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
  box("#3c7a35", x + 10 * k, y - 52 * k, 9 * k, 52 * k);
  box("#3c7a35", x, y - 38 * k, 6 * k, 18 * k); box("#3c7a35", x, y - 25 * k, 12 * k, 6 * k);
  box("#3c7a35", x + 22 * k, y - 46 * k, 6 * k, 20 * k); box("#3c7a35", x + 16 * k, y - 31 * k, 12 * k, 6 * k);
}
function drawThing(o) {
  const y = groundY - o.up - o.h;
  if (o.type === "cactus") {
    for (let i = 0; i < o.count; i++) cactus(o.x + i * 28, groundY, 1);
    return;
  }
  if (o.type === "bird") {
    box("#6b4a7a", o.x, y + 10, 38, 8); box("#f08a24", o.x - 6, y + 12, 7, 4);
    return box("#6b4a7a", o.x + 14, y + (frame % 24 < 12 ? 0 : 14), 12, 12);
  }
  ctx.beginPath();
  if (o.type === "weed") {
    ctx.strokeStyle = "#8a5a24"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(o.x + 19, y + 17, 18, 8, i * 0.8 - scroll / 25, 0, 7); ctx.stroke(); }
  } else {
    ctx.fillStyle = "#1e88e5"; ctx.moveTo(o.x + 9, y); ctx.lineTo(o.x + 17, y + 14);
    ctx.arc(o.x + 9, y + 15, 8.5, 0, Math.PI); ctx.fill();
  }
}
// ----- Sao và sao băng (ban đêm) -----
const STAR_COUNT = 120; // muốn nhiều sao hơn thì tăng số này
const stars = Array.from({ length: STAR_COUNT }, () => ({ x: Math.random(), y: Math.random() * 0.65, size: 1 + Math.random() * 2, phase: Math.random() * 7 }));
function drawStars() {
  const t = performance.now() / 1000;
  stars.forEach((st) => {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + st.phase); // lấp lánh
    box("#fff", st.x * W, st.y * H, st.size, st.size);
  });
  for (let i = 0; i < 3; i++) { // 3 sao băng, bay lệch thời gian nhau
    const time = t + i * 1.3, k = (time % 4) / 0.9; // 4 giây một lượt, bay trong 0,9 giây
    if (k > 1) continue;
    const turn = Math.floor(time / 4);
    const x = W * (0.35 + ((turn * 0.37 + i * 0.29) % 0.65)) - k * 260, y = H * (0.05 + i * 0.09) + k * 130;
    for (let j = 0; j < 14; j++) { // đuôi mờ dần
      ctx.globalAlpha = (1 - j / 14) * (1 - k * k);
      box("#fff6c8", x + j * 5, y - j * 2.5, 4, 3);
    }
  }
  ctx.globalAlpha = 1;
}
function draw() {
  const night = state === "play" && Math.floor(score / 500) % 2;
  box(night ? "#16204a" : "#8fd0ee", 0, 0, W, H);
  if (night) drawStars();
  ctx.fillStyle = night ? "#f4f1d0" : "#ffd34d"; ctx.beginPath(); ctx.arc(W * 0.25, H * 0.3, 20, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const x = ((i * 290 - scroll * 0.15) % (W + 200) + W + 200) % (W + 200) - 100, y = 40 + (i % 3) * 50;
    box(night ? "#39446f" : "#fff", x, y, 80, 16); box(night ? "#39446f" : "#fff", x + 18, y - 12, 38, 14);
  }
  for (let x = 0; x < W; x += 8) {
    const t = groundY - 35 - 18 * Math.sin((x + scroll * 0.3) / 90);
    box(night ? "#4d4266" : "#e8b86d", x, t, 9, groundY - t);
  }
  box(night ? "#6b5740" : "#f4cc85", 0, groundY, W, H - groundY);
  for (let i = 0; i < 30; i++) box("#a9763c", ((i * 97 - scroll) % W + W) % W, groundY + 8 + (i * 37) % 70, 5, 3);
  if (state === "menu") { cactus(W * 0.04, groundY, 2); cactus(W * 0.93, groundY, 1.6); return drawDino(W * 0.15, groundY + 8); }
  things.forEach(drawThing);
  drawDino(72, groundY);
  box("#3a2008", 16, 16, 164, 18); box("#1e88e5", 18, 18, Math.max(0, water) * 1.6, 14);
  ctx.fillStyle = night ? "#fff" : "#4a2c0c"; ctx.font = "bold 18px monospace"; ctx.textAlign = "left";
  ctx.fillText("Nước", 188, 31);
  ctx.textAlign = "right"; ctx.fillText("Kỷ lục " + best + "   Điểm " + Math.floor(score), W - 16, 31);
  if (over) {
    ctx.textAlign = "center"; ctx.font = "bold 30px monospace";
    ctx.fillText(water <= 0 ? "HẾT NƯỚC!" : "VA PHẢI RỒI!", W / 2, H * 0.35);
    ctx.font = "16px monospace"; ctx.fillText("Space: chơi lại   Esc: menu", W / 2, H * 0.35 + 30);
  }
}
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  acc += Math.min(now - last, 100); last = now;
  for (; acc >= 1000 / 60; acc -= 1000 / 60) {   // tốc độ như nhau trên mọi màn hình
    if (state === "menu") scroll += 0.5; else if (!over) update();
  }
  draw();
}
resize(); reset(); menu(); requestAnimationFrame(loop);