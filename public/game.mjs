import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const ctx = canvas ? canvas.getContext('2d') : null;

let currentPlayer = null;
let playersMap = {};
let currentCollectible = null;
const speed = 5;

function render() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (currentCollectible) {
    ctx.fillStyle = 'gold';
    ctx.fillRect(currentCollectible.x, currentCollectible.y, 20, 20);
  }

  const allPlayers = Object.values(playersMap);
  for (const p of allPlayers) {
    ctx.fillStyle = p.id === (currentPlayer && currentPlayer.id) ? 'cyan' : 'tomato';
    ctx.fillRect(p.x, p.y, 30, 30);
  }

  if (currentPlayer) {
    const playerObj = new Player(currentPlayer);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px sans-serif';
    ctx.fillText(playerObj.calculateRank(allPlayers), 10, 20);
  }

  requestAnimationFrame(render);
}

socket.on('init', ({ id, players, collectible }) => {
  playersMap = {};
  for (const key of Object.keys(players)) {
    playersMap[key] = new Player(players[key]);
  }
  currentPlayer = playersMap[id];
  currentCollectible = new Collectible(collectible);
  render();
});

socket.on('new-player', (playerData) => {
  playersMap[playerData.id] = new Player(playerData);
});

socket.on('player-moved', (playerData) => {
  if (playersMap[playerData.id]) {
    playersMap[playerData.id].x = playerData.x;
    playersMap[playerData.id].y = playerData.y;
  } else {
    playersMap[playerData.id] = new Player(playerData);
  }
});

socket.on('item-collected', ({ player, collectible }) => {
  if (playersMap[player.id]) {
    playersMap[player.id].score = player.score;
  }
  currentCollectible = new Collectible(collectible);
});

socket.on('player-disconnected', (id) => {
  delete playersMap[id];
});

window.addEventListener('keydown', (e) => {
  if (!currentPlayer) return;

  let dir = null;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dir = 'up';
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dir = 'down';
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = 'left';
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 'right';

  if (!dir) return;

  currentPlayer.movePlayer(dir, speed);
  socket.emit('move', {
    id: currentPlayer.id,
    x: currentPlayer.x,
    y: currentPlayer.y,
  });

  if (currentCollectible && currentPlayer.collision(currentCollectible)) {
    socket.emit('collect-item', currentCollectible.id);
  }
});