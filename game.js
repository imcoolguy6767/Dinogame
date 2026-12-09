// =====================================================
// DINO DESERT RUN: menu, sa mạc ngày/đêm, bảng xếp hạng Cloudflare
// =====================================================
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

// Dán link Cloudflare Worker vào đây, ví dụ "https://dino-leaderboard.ten.workers.dev"
const API_URL = "";

const groundY = 200, gravity = 0.6, jumpPower = -12;
const startSpeed = 4.5, maxSpeed = 13, birdStartScore = 200;
const standW = 44, standH = 47, duckW = 59, duckH = 30; // kích thước gốc của sprite Chrome

// ----- Hình ảnh -----
// Hình ảnh được nhúng thẳng vào code (dạng chuỗi), nên không cần thư mục images nữa.
const SPRITES = {
 "dino.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAvCAYAAACYECivAAAAyUlEQVR42u2XQQ6AIAwEwfhDeGb7Rj15kEhAaAmU7VlLM1m2i3Mo3fLaB4QQrp7/mfk14wHCQmRzpIcRJiJHRN19lpPEOeqgGKNIn+UIY2AMDJcQWghmCU+7mnPk1yX8EPmrqVayrefs6RLSUdKmS6SUShrTCuj7aDjnGlJkn75/+9nR8GwZAvESA5cGZmbfmyNMBvheKMdXw5lJ23txSG82EJYmLX0f7C6OknuMcpf93nQp1dacC8Latx8u8eXLNTqt/c4sYZR23bBCXZFo2alfAAAAAElFTkSuQmCC",
 "dino_run1.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAvCAYAAACYECivAAAAy0lEQVR42u2XSxLEIAhETWpuiMeEM2ZWWWRqrHxsjUKzF6hX2DQpMdrG0rqAiGw1783s0ONKwiCyJdLdCKtqUtXqPNONxKdXoZwzJM90hNkwG6ZKgBaCW8LDruYS+XkJ70TuztRTsk/rxFQJtJX0qRK/lM5mrJVBjzPDJdVAkd3z3s3nZ4ZH8xC0l2z4rGEzW2p9hEsDXwtl/ZdwZNL+Lg70ZiNhNGn0f/B/NZdIX3F1CNrxCPfW7DhX81vbMI69FJGt95UyJWFG6/gCd3tXdVvQQYEAAAAASUVORK5CYII=",
 "dino_run2.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAvCAYAAACYECivAAAAyElEQVR42u2XwQ7EIAhEtekf6mfCN3ZPPeymxihjV3G4C+RlhCEExtiIowuklC7Le1X96vEgYRDZEunXCItIEBFznuUkcb5VKOcMybMcYTbMhjklQAvBLeFpV3OJ/LqEbyKtmuol21tnzymBtpI+p8QvpZrGRhn0fTRcmhoosnfe1nx+NDybh6C9ZMO1hlU1Wn2ESwNvhXI8JZyZtL+LA73ZSBhNGv0f/F/NNd/c6qtJ2Ep6e8Ldq/lf25D28knryGtmOcKM0fEBmUdbdb/4QAcAAAAASUVORK5CYII=",
 "dino_duck1.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADsAAAAeCAYAAACSRGY2AAAAY0lEQVR42u3UQQ7AIAhEUWl6wzknZ9QVGxdN05bE4n97BDJqawAAAAAAAFiBpC6pV9zt/EsAb+rd3S6XnRtEQdZAd3qUTvar5xTnWFaDDJH80xmPnT5fy75CKyHZqgmTbNWEB05SH9d25pG8AAAAAElFTkSuQmCC",
 "dino_duck2.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADsAAAAeCAYAAACSRGY2AAAAaElEQVR42u3UQQ6AIAxE0cF4w3JMekZcsXFhjNgE63/7UpopSAAAAAAAAFiBmXUz6xln278SwEy9u5fLYc8NRkHUhe70SJ3sW89pnFOiGkRorUmSaq2P6rc/fb4leoVWQrJZEybZrAkfitge15/d0DwAAAAASUVORK5CYII=",
 "dino_dead.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAvCAYAAACYECivAAAA00lEQVR42u2YQQ6AIAwExfhD+kz6Rj15kEjQ0qKU7c1EyzpZyuqyoGwrWC8QY9xbnmfmi8YVhJXIlkhvvciklC7XRCTq09USRCQWOqyHt56L5bb4teBWKwxrCQiGYIw1o8pDz/jh5wwrpTfTDj3Sdeb0sHaUdEU4lCjVPGYV0OfxcGlqaJE9+77t58fDX51kCD8QLBXMzKE1R7iMl61Q1ruGfybt72eg9skGwtqktfeD34OjNj16TZf5vulyqtKcC8LWux9T4m4uP/Hp0/vcEkZZ1wEiG1yKIdxiQwAAAABJRU5ErkJggg==",
 "bird1.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAoCAYAAACB4MgqAAAAiklEQVR42u2YQQ7AIAgE1fSHvJM31mvjRdrGRXDnZuLBjCsBSyGEEBKZat0oIvdzrarV8+AtqvHrreldaOkybjXtlfU8Gd810/kyjjb9923kqyqo+v7V/HnGvd/GucZXmZ9ln8ZXZ328gbz9OBprXadxdN9O4+gJicbRs2hY4zx4+Iyj/lnCGidoOrYjKlyg0s4wAAAAAElFTkSuQmCC",
 "bird2.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAoCAYAAACB4MgqAAAAiUlEQVR42u3WUQqAIBBFUZV2OOt0jfYVRFCpOGOT9/5FQXB6RSGQs0SkiEixvm/yCpa8yiNuLe9WPLZIno9zzvHp/N11y4tvrdI9m9eQ/9/Ga6UPydbr2fioTVtt3v/Grf/wEO/d6iz59cRnvxvrimvJv20fce3NX58A4qPka7/rbsWJiIiIvtwOHRU/743TQdYAAAAASUVORK5CYII=",
 "cactus_large.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAAyCAYAAACpgnCWAAAAj0lEQVR42u2WWwoAIQhFS9qh62yN9TUQMYk2Ggxd/xLzXCgfKR2wrA1k5jb7aq2q+7QLkPxbkK8GCCA/hxTvhGOBPh2BogDjuUgKXN9kpQC/CxBAALkZkiMaYug8Wa2wFDE/5nzkPaje8uTdJdoiTqVeAmsgKEZAAAHkesiqkZIUzMzN0vq9h99Zi1pCzNYBGiI6NbuOkuUAAAAASUVORK5CYII=",
 "cactus_small.png": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABEAAAAjCAYAAABy3+FcAAAAcElEQVR42mNgoAJgxCcZHBz8H8Zeu3YtTrVMxBiAjU+UIaSAgTUE2XtMlBgAowdhmOCLQqIMQffj0IriYWwIC7lJnWougZUxTJQaQLJ3cJVuLMT6m2Ds4Cs/SYpiSgxiJCU6cVk0mndGDRlahlAFAACIVyYfSJIsnwAAAABJRU5ErkJggg=="
};

const missing = []; // danh sách ảnh không tải được (sẽ hiện chữ đỏ trên màn hình game)
const loadImg = (f) => {
  const i = new Image();
  i.onerror = () => missing.push(f);
  i.src = SPRITES[f] || "images/" + f;
  return i;
};
const dinoIdle = loadImg("dino.png"), dinoDead = loadImg("dino_dead.png"), cactusLarge = loadImg("cactus_large.png"), cactusSmall = loadImg("cactus_small.png");
const runImgs = [loadImg("dino_run1.png"), loadImg("dino_run2.png")];
const duckImgs = [loadImg("dino_duck1.png"), loadImg("dino_duck2.png")];
const birdImgs = [loadImg("bird1.png"), loadImg("bird2.png")];

// ----- Lưu trên máy người chơi -----
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
let playerName = store.get("dino_name", "");
let diff = parseFloat(store.get("dino_diff", "1"));
let highScore = parseInt(store.get("dino_hi", "0"), 10);

// ----- Trạng thái -----
let state = "menu";       // "menu" hoặc "playing"
let canResume = false;    // có ván đang tạm dừng để tiếp tục không
let dino, obstacles, score, speed, spawnTimer, gameOver = false;
let frameCount = 0, scrollX = 0, ducking = false;
let nightT = 0, nightTarget = 0;   // 0 = ngày, 1 = đêm (chuyển mượt)

function resetGame() {
  dino = { x: 50, y: groundY - standH, width: standW, height: standH, velocityY: 0, onGround: true };
  obstacles = []; score = 0; speed = startSpeed * diff;
  spawnTimer = 60; gameOver = false; frameCount = 0; nightTarget = 0;
}

// ----- Menu -----
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  if (id) $(id).classList.remove("hidden");
}
function goMenu() {
  state = "menu";
  $("btn-resume").classList.toggle("hidden", !canResume);
  show("s-menu");
}
$("btn-play").onclick = () => { resetGame(); canResume = false; state = "playing"; show(null); };
$("btn-resume").onclick = () => { state = "playing"; show(null); };
$("btn-how").onclick = () => show("s-how");
$("btn-set").onclick = () => { $("in-name").value = playerName; $("in-diff").value = String(diff); show("s-set"); };
$("btn-lb").onclick = () => { show("s-lb"); loadScores(); };
document.querySelectorAll(".back").forEach((b) => (b.onclick = goMenu));
$("btn-save").onclick = () => {
  playerName = $("in-name").value.trim().slice(0, 12);
  diff = parseFloat($("in-diff").value);
  store.set("dino_name", playerName); store.set("dino_diff", diff);
  goMenu();
};

// ----- Bảng xếp hạng (Cloudflare) -----
async function loadScores() {
  const ol = $("lb-list");
  if (!API_URL) { ol.textContent = "Chưa nối Cloudflare."; return; }
  ol.textContent = "Đang tải...";
  try {
    const rows = await (await fetch(API_URL + "/scores")).json();
    ol.textContent = rows.length ? "" : "Chưa có ai. Hãy là người đầu tiên!";
    rows.forEach((r) => {
      const li = document.createElement("li");
      li.textContent = r.name + " — " + r.score;
      ol.appendChild(li);
    });
  } catch (e) { ol.textContent = "Không tải được bảng xếp hạng."; }
}
function submitScore(s) {
  if (!API_URL || !playerName || s < 1) return;
  fetch(API_URL + "/scores", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: playerName, score: s })
  }).catch(() => {});
}

// ----- Điều khiển -----
function jump() { if (dino.onGround) { dino.velocityY = jumpPower; dino.onGround = false; } }

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  if (e.code === "Escape" || e.code === "KeyP") {
    if (state === "playing") { canResume = !gameOver; goMenu(); }
    return;
  }
  if (state !== "playing") return;
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    if (e.repeat) return;
    gameOver ? resetGame() : jump();
  }
  if (e.code === "ArrowDown") { e.preventDefault(); ducking = true; }
});
document.addEventListener("keyup", (e) => { if (e.code === "ArrowDown") ducking = false; });
canvas.addEventListener("pointerdown", () => {
  if (state === "playing") gameOver ? resetGame() : jump();
});

// ----- Vật cản -----
function spawnObstacle() {
  if (score > birdStartScore && Math.random() < 0.3) {
    const levels = [groundY - 44, groundY - 72, groundY - 100]; // thấp, vừa, cao
    obstacles.push({ type: "bird", x: canvas.width, y: levels[Math.floor(Math.random() * 3)], width: 46, height: 40 });
  } else {
    const count = Math.floor(Math.random() * 3) + 1;       // chùm 1 đến 3 cây
    const small = Math.random() < 0.5;                     // xương rồng nhỏ hoặc lớn
    const cw = small ? 17 : 25, ch = small ? 35 : 50;
    obstacles.push({ type: "cactus", small, x: canvas.width, y: groundY - ch, width: count * cw, height: ch, count });
  }
}
function isColliding(a, b) {
  const m = 5;
  return a.x + m < b.x + b.width && a.x + a.width - m > b.x && a.y + m < b.y + b.height && a.y + a.height - m > b.y;
}

// ----- Cập nhật -----
function update() {
  if (state !== "playing" || gameOver) return;
  frameCount++; scrollX += speed;

  const isDucking = ducking && dino.onGround;
  const bottom = dino.y + dino.height;
  dino.width = isDucking ? duckW : standW;
  dino.height = isDucking ? duckH : standH;
  dino.y = bottom - dino.height;

  dino.velocityY += (ducking && !dino.onGround) ? gravity * 3 : gravity;
  dino.y += dino.velocityY;
  if (dino.y >= groundY - dino.height) { dino.y = groundY - dino.height; dino.velocityY = 0; dino.onGround = true; }

  if (--spawnTimer <= 0) { spawnObstacle(); spawnTimer = Math.floor((300 + Math.random() * 250) / speed); }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= o.type === "bird" ? speed + 1.5 : speed;
    if (isColliding(dino, o)) {
      gameOver = true;
      const s = Math.floor(score);
      if (s > highScore) { highScore = s; store.set("dino_hi", s); }
      submitScore(s);
    }
    if (o.x + o.width < 0) obstacles.splice(i, 1);
  }

  score += 0.15;
  if (speed < maxSpeed * diff) speed += 0.0008;
  nightTarget = Math.floor(score / 700) % 2;
}

// ----- Vẽ nền sa mạc -----
const mix = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
const stars = Array.from({ length: 30 }, () => ({ x: Math.random() * 800, y: Math.random() * 110, r: Math.random() * 1.5 + 1 }));
const specks = Array.from({ length: 30 }, () => ({ x: Math.random() * 800, y: groundY + 6 + Math.random() * 40 }));

function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function dunes(par, base, amp, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, groundY);
  for (let x = 0; x <= 800; x += 10) {
    const o = scrollX * par;
    ctx.lineTo(x, base - amp * Math.sin((x + o) / 90) - amp * 0.5 * Math.sin((x + o) / 37));
  }
  ctx.lineTo(800, groundY); ctx.closePath(); ctx.fill();
}
function drawBackground() {
  const t = nightT;
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, mix([110, 185, 235], [8, 12, 40], t));
  g.addColorStop(1, mix([253, 232, 176], [43, 47, 94], t));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 800, 250);

  ctx.fillStyle = "#fff"; ctx.globalAlpha = t * 0.9;
  stars.forEach((s) => ctx.fillRect(s.x, s.y, s.r, s.r));

  ctx.globalAlpha = 1 - t;                       // mặt trời vàng, lặn khi đêm
  const sy = 55 + t * 150;
  circle(690, sy, 44, "rgba(255,200,58,.25)"); circle(690, sy, 27, "#ffc83a");

  ctx.globalAlpha = t;                           // mặt trăng sáng, mọc khi đêm
  const my = 205 - t * 150;
  circle(690, my, 42, "rgba(244,241,208,.22)"); circle(690, my, 25, "#f4f1d0");
  circle(682, my - 6, 5, "#d8d3a8"); circle(699, my + 7, 4, "#d8d3a8"); circle(690, my - 12, 3, "#d8d3a8");
  ctx.globalAlpha = 1;

  dunes(0.15, 150, 28, mix([232, 194, 122], [58, 51, 80], t));
  dunes(0.4, 172, 18, mix([217, 169, 90], [46, 42, 64], t));
  ctx.fillStyle = mix([224, 176, 98], [90, 74, 56], t); ctx.fillRect(0, groundY, 800, 50);
  ctx.fillStyle = mix([150, 100, 40], [170, 150, 110], t); ctx.fillRect(0, groundY, 800, 2);
  specks.forEach((s) => ctx.fillRect((((s.x - scrollX) % 800) + 800) % 800, s.y, 3, 2));
}

// ----- Vẽ -----
// Chỉ vẽ ảnh khi đã tải xong, thiếu ảnh thì bỏ qua thay vì làm đứng game
function safeDraw(im, ...args) {
  if (im.complete && im.naturalWidth > 0) ctx.drawImage(im, ...args);
}
function draw() {
  drawBackground();
  ctx.filter = nightT > 0.5 ? "brightness(2.6)" : "none"; // ban đêm làm sáng nhân vật

  let cur = dinoIdle, w = dino.width, h = dino.height, y = dino.y;
  if (gameOver) { cur = dinoDead; w = standW; h = standH; y = dino.y + dino.height - standH; }
  else if (dino.onGround) { const s = Math.floor(frameCount / 6) % 2; cur = ducking ? duckImgs[s] : runImgs[s]; }
  safeDraw(cur, dino.x, y, w, h);

  for (const o of obstacles) {
    if (o.type === "bird") safeDraw(birdImgs[Math.floor(frameCount / 12) % 2], o.x, o.y, o.width, o.height);
    else {
      const im = o.small ? cactusSmall : cactusLarge, cw = o.small ? 17 : 25;
      for (let i = 0; i < o.count; i++) safeDraw(im, o.x + i * cw, o.y, cw, o.height);
    }
  }
  ctx.filter = "none";

  const ink = mix([90, 59, 18], [244, 241, 208], nightT);
  ctx.fillStyle = ink; ctx.font = "bold 20px monospace"; ctx.textAlign = "right";
  ctx.fillText("HI " + String(highScore).padStart(5, "0") + "   " + String(Math.floor(score)).padStart(5, "0"), 780, 30);
  if (playerName) { ctx.font = "14px monospace"; ctx.textAlign = "left"; ctx.fillText(playerName, 20, 28); }

  if (missing.length) {
    ctx.fillStyle = "#c00"; ctx.font = "13px monospace"; ctx.textAlign = "left";
    ctx.fillText("Không tải được ảnh: " + missing.join(", "), 12, 242);
  }

  if (gameOver && state === "playing") {
    ctx.textAlign = "center"; ctx.font = "bold 32px monospace";
    ctx.fillText("GAME OVER", 400, 90);
    ctx.font = "16px monospace";
    ctx.fillText("Space: chơi lại   Esc: menu", 400, 118);
    if (!playerName) ctx.fillText("Đặt tên trong Cài đặt để lên bảng xếp hạng", 400, 142);
  }
}

function gameLoop() {
  requestAnimationFrame(gameLoop);
  nightT += (nightTarget - nightT) * 0.02;
  if (state !== "playing") scrollX += 0.5; // menu: sa mạc trôi nhẹ
  update(); draw();
}
resetGame();
goMenu();
gameLoop();