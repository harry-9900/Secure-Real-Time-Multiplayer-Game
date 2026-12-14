const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const helmet = require('helmet');

const app = express();

// সিকিউরিটি হেডারসমূহ (helmet@^3.21.3)
app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.route('/').get((req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

const portNum = process.env.PORT || 3000;
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
});

const io = socket(server);
const players = {};
let collectible = {
  id: 'item-1',
  value: 1,
  x: 200,
  y: 200,
};

function randomCoord(max) {
  return Math.floor(Math.random() * max) + 20;
}

io.on('connection', (socket) => {
  players[socket.id] = {
    id: socket.id,
    score: 0,
    x: randomCoord(400),
    y: randomCoord(400),
  };

  socket.emit('init', {
    id: socket.id,
    players,
    collectible,
  });

  socket.broadcast.emit('new-player', players[socket.id]);

  socket.on('move', (data) => {
    const player = players[socket.id];
    if (!player || !data) return;

    player.x = data.x;
    player.y = data.y;
    io.emit('player-moved', player);
  });

  socket.on('collect-item', (itemId) => {
    const player = players[socket.id];
    if (!player || itemId !== collectible.id) return;

    player.score += collectible.value;
    collectible = {
      id: `item-${Date.now()}`,
      value: 1,
      x: randomCoord(400),
      y: randomCoord(400),
    };

    io.emit('item-collected', {
      player,
      collectible,
    });
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('player-disconnected', socket.id);
  });
});

module.exports = app;