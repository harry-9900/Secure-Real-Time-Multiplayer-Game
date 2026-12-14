import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const ctx = canvas ? canvas.getContext('2d') : null;

let currentPlayer = null;
let playersMap = {};
let currentCollectible = null;
const speed = 6;
const topBarHeight = 44;

function drawTopBar(rankStr) {
  if (!ctx || !canvas) return;

  ctx.fillStyle = '#252500';
  ctx.fillRect(0, 0, canvas.width, topBarHeight);

  ctx.strokeStyle = '#6b6b2b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, topBarHeight);
  ctx.lineTo(canvas.width, topBarHeight);
  ctx.stroke();

  ctx.fillStyle = '#e5e5b8';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText('Controls: WASD', 16, topBarHeight / 2);

  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText('Coin Race', canvas.width / 2, topBarHeight / 2);

  ctx.textAlign = 'right';
  ctx.font = 'bold 14px "Courier New", monospace';
  const formattedRank = rankStr.replace(/^Rank:\s*(\d+)\/(\d+)$/, 'Rank: $1 / $2');
  ctx.fillText(formattedRank, canvas.width - 16, topBarHeight / 2);
}

function drawAvatar(player, isSelf) {
  if (!ctx) return;

  const { x, y, width = 28, height = 28 } = player;

  // অ্যাভাটারের মাথা ও কান (ডেমো পেজের মতো স্টাইল)
  ctx.fillStyle = isSelf ? '#ffffff' : '#d8d8d8';
  ctx.fillRect(x + 4, y + 6, width - 8, height - 8);

  // বাঁ ও ডান কান
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 6);
  ctx.lineTo(x + 9, y);
  ctx.lineTo(x + 12, y + 6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + width - 12, y + 6);
  ctx.lineTo(x + width - 9, y);
  ctx.lineTo(x + width - 5, y + 6);
  ctx.closePath();
  ctx.fill();

  // চোখ
  ctx.fillStyle = '#111111';
  ctx.fillRect(x + 9, y + 12, 3, 4);
  ctx.fillRect(x + width - 12, y + 12, 3, 4);

  // গালে হালকা রঙ
  ctx.fillStyle = isSelf ? '#ff7a90' : '#ffb74d';
  ctx.fillRect(x + 6, y + 16, 3, 2);
  ctx.fillRect(x + width - 9, y + 16, 3, 2);
}

function drawCollectible(item) {
  if (!ctx || !item) return;

  const radius = (item.width || 16) / 2;
  const cx = item.x + radius;
  const cy = item.y + radius;

  ctx.fillStyle = '#9ea3a8';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  if (!ctx || !canvas) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1e1e00';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const allPlayers = Object.values(playersMap);
  const rankText = currentPlayer
    ? currentPlayer.calculateRank(allPlayers)
    : 'Rank: 1/1';

  drawTopBar(rankText);
  drawCollectible(currentCollectible);

  for (const p of allPlayers) {
    const isSelf = Boolean(currentPlayer && p.id === currentPlayer.id);
    drawAvatar(p, isSelf);
  }

  requestAnimationFrame(render);
}

socket.on('init', ({ id, players, collectible }) => {
  playersMap = {};
  Object.keys(players || {}).forEach((key) => {
    playersMap[key] = new Player(players[key]);
  });
  currentPlayer = playersMap[id] || new Player({ id });
  playersMap[currentPlayer.id] = currentPlayer;
  currentCollectible = collectible ? new Collectible(collectible) : null;
  render();
});

socket.on('new-player', (playerData) => {
  if (!playerData || !playerData.id) return;
  playersMap[playerData.id] = new Player(playerData);
});

socket.on('player-moved', (playerData) => {
  if (!playerData || !playerData.id) return;
  if (playersMap[playerData.id]) {
    playersMap[playerData.id].x = playerData.x;
    playersMap[playerData.id].y = playerData.y;
    if (typeof playerData.score === 'number') {
      playersMap[playerData.id].score = playerData.score;
    }
  } else {
    playersMap[playerData.id] = new Player(playerData);
  }
});

socket.on('item-collected', ({ player, collectible }) => {
  if (player && player.id) {
    if (!playersMap[player.id]) {
      playersMap[player.id] = new Player(player);
    } else {
      playersMap[player.id].score = player.score;
      playersMap[player.id].x = player.x;
      playersMap[player.id].y = player.y;
    }
  }
  currentCollectible = collectible ? new Collectible(collectible) : null;
});

socket.on('player-disconnected', (disconnectedId) => {
  delete playersMap[disconnectedId];
});

window.addEventListener('keydown', (event) => {
  if (!currentPlayer || !canvas) return;

  let dir = null;
  if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
    dir = 'up';
  } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
    dir = 'down';
  } else if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
    dir = 'left';
  } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
    dir = 'right';
  }

  if (!dir) return;
  event.preventDefault();

  currentPlayer.movePlayer(dir, speed);

  // ক্যানভাসের সীমানার ভেতরে রাখা
  currentPlayer.x = Math.max(
    10,
    Math.min(canvas.width - currentPlayer.width - 10, currentPlayer.x)
  );
  currentPlayer.y = Math.max(
    topBarHeight + 10,
    Math.min(canvas.height - currentPlayer.height - 10, currentPlayer.y)
  );

  socket.emit('move', {
    id: currentPlayer.id,
    x: currentPlayer.x,
    y: currentPlayer.y,
  });

  if (currentCollectible && currentPlayer.collision(currentCollectible)) {
    socket.emit('collect-item', currentCollectible.id);
  }
});