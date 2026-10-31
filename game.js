// =====================================================
// DINO GAME - bản hoàn chỉnh
// Mọi dòng bắt đầu bằng // là GHI CHÚ, máy tính bỏ qua.
// =====================================================

// ----- 1. LẤY TẤM BẢNG VẼ -----
const canvas = document.getElementById("game"); // tìm canvas trong index.html
const ctx = canvas.getContext("2d");            // "cây bút" để vẽ lên canvas
const dinoIdle = new Image();
dinoIdle.src = "images/dino.png";
const dinoRun1 = new Image();
dinoRun1.src = "images/dino_run1.png";
const dinoRun2 = new Image();
dinoRun2.src = "images/dino_run2.png";

let frameCount = 0; // đếm số khung hình, dùng để đổi chân
const cactusImg = new Image();
cactusImg.src = "images/cactus.png";

// ----- 2. CÁC CON SỐ CÓ THỂ TỰ CHỈNH -----
const groundY = 200;     // vị trí mặt đất (tính từ mép trên canvas)
const gravity = 0.8;     // trọng lực: càng lớn thì rơi càng nhanh
const jumpPower = -13;   // lực nhảy: số âm = đi lên, càng âm càng cao
const startSpeed = 5;    // tốc độ chạy lúc bắt đầu
const maxSpeed = 14;     // tốc độ tối đa

// ----- 3. BIẾN LƯU TRẠNG THÁI GAME -----
let dino;             // khủng long
let obstacles;        // danh sách xương rồng đang có trên màn hình
let score;            // điểm hiện tại
let highScore = 0;    // điểm cao nhất (chỉ nhớ đến khi tải lại trang)
let speed;            // tốc độ hiện tại
let spawnTimer;       // đếm ngược để tạo xương rồng tiếp theo
let gameOver;         // true = đã thua

// Hàm này đặt mọi thứ về trạng thái ban đầu (dùng lúc mở game và lúc chơi lại)
function resetGame() {
  dino = {
    x: 50,
    y: groundY - 44,   // đứng trên mặt đất
    width: 40,
    height: 44,
    velocityY: 0,      // tốc độ lên/xuống (âm = đang bay lên)
    onGround: true     // đang đứng trên đất hay không
  };
  obstacles = [];
  score = 0;
  speed = startSpeed;
  spawnTimer = 60;     // sau 60 khung hình thì xuất hiện xương rồng đầu tiên
  gameOver = false;
}

// ----- 4. ĐIỀU KHIỂN -----
function jump() {
  if (dino.onGround) {            // chỉ nhảy được khi đang đứng trên đất
    dino.velocityY = jumpPower;
    dino.onGround = false;
  }
}

// Khi có phím được nhấn
document.addEventListener("keydown", function (event) {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();       // không cho phím Space làm trang cuộn xuống
    if (gameOver) {
      resetGame();                // đang thua thì nhấn phím để chơi lại
    } else {
      jump();
    }
  }
});

// Cho phép chạm/nhấp chuột vào canvas để nhảy (dùng được trên điện thoại)
canvas.addEventListener("pointerdown", function () {
  if (gameOver) {
    resetGame();
  } else {
    jump();
  }
});

// ----- 5. TẠO XƯƠNG RỒNG -----
function spawnObstacle() {
  const count = Math.floor(Math.random() * 3) + 1; // ngẫu nhiên 1 đến 4 cây
  const width = count * 20;
  const height = 44;
  obstacles.push({
    x: canvas.width,
    y: groundY - height,
    width: width,
    height: height,
    count: count
  });
}

// ----- 6. KIỂM TRA VA CHẠM -----
// Hai hình chữ nhật chạm nhau khi chúng chồng lên nhau ở cả chiều ngang lẫn dọc
function isColliding(a, b) {
  const margin = 4; // nới lỏng một chút cho công bằng
  return (
    a.x + margin < b.x + b.width &&
    a.x + a.width - margin > b.x &&
    a.y + margin < b.y + b.height &&
    a.y + a.height - margin > b.y
  );
}

// ----- 7. CẬP NHẬT: TÍNH VỊ TRÍ MỚI MỖI KHUNG HÌNH -----
function update() {
  if (gameOver) return; // thua rồi thì dừng mọi chuyển động
frameCount++;
  // Khủng long: trọng lực kéo xuống, rồi di chuyển theo tốc độ
  dino.velocityY += gravity;
  dino.y += dino.velocityY;

  // Chạm đất thì dừng lại, không rơi xuyên qua
  if (dino.y >= groundY - dino.height) {
    dino.y = groundY - dino.height;
    dino.velocityY = 0;
    dino.onGround = true;
  }

  // Đếm ngược để tạo xương rồng mới
  spawnTimer--;
  if (spawnTimer <= 0) {
    spawnObstacle();
    // khoảng cách đến xương rồng tiếp theo ngẫu nhiên, game nhanh thì khoảng chờ ngắn lại
    spawnTimer = Math.floor((300 + Math.random() * 250) / speed);
  }

  // Xương rồng chạy từ phải sang trái
  for (let i = obstacles.length - 1; i >= 0; i--) {
    obstacles[i].x -= speed;

    // Va chạm với khủng long thì thua
    if (isColliding(dino, obstacles[i])) {
      gameOver = true;
      highScore = Math.max(highScore, Math.floor(score));
    }

    // Xương rồng ra khỏi màn hình thì xoá đi cho nhẹ
    if (obstacles[i].x + obstacles[i].width < 0) {
      obstacles.splice(i, 1);
    }
  }

    // Điểm tăng dần, tốc độ cũng tăng dần (nhưng không vượt maxSpeed)
  score += 0.15;
  if (speed < maxSpeed) {
    speed += 0.0008;
  }
    // Cứ 700 điểm đổi giữa ngày và đêm
  const isNight = Math.floor(score / 700) % 2 === 1;
  document.body.classList.toggle("night", isNight);
}

// ----- 8. VẼ: VẼ MỌI THỨ LÊN CANVAS -----
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height); // xoá sạch khung hình cũ

  // Mặt đất
  ctx.fillStyle = "#535353";
  ctx.fillRect(0, groundY, canvas.width, 2);

let currentImg = dinoIdle; // đang nhảy thì dùng hình hai chân thẳng
if (dino.onGround) {
  // cứ 6 khung hình đổi chân một lần
  currentImg = Math.floor(frameCount / 6) % 2 === 0 ? dinoRun1 : dinoRun2;
}
ctx.drawImage(currentImg, dino.x, dino.y, dino.width, dino.height);

// Các xương rồng
for (const o of obstacles) {
  for (let i = 0; i < o.count; i++) {
    ctx.drawImage(cactusImg, o.x + i * 20, o.y, 20, o.height);
  }
}

  // Điểm số ở góc phải trên
  ctx.fillStyle = "#535353";
  ctx.font = "20px monospace";
  ctx.textAlign = "right";
  const scoreText = String(Math.floor(score)).padStart(5, "0");
  const hiText = String(highScore).padStart(5, "0");
  ctx.fillText("HI " + hiText + "   " + scoreText, canvas.width - 20, 30);

  // Màn hình thua
  if (gameOver) {
    ctx.textAlign = "center";
    ctx.font = "32px monospace";
    ctx.fillText("GAME OVER", canvas.width / 2, 100);
    ctx.font = "16px monospace";
    ctx.fillText("Nhấn Space để chơi lại", canvas.width / 2, 130);
  }
}

// ----- 9. VÒNG LẶP GAME -----
// Chạy khoảng 60 lần mỗi giây: cập nhật -> vẽ -> lặp lại
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ----- 10. BẮT ĐẦU -----
resetGame();
gameLoop();