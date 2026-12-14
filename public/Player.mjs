class Player {
  constructor({
    x = 100,
    y = 100,
    score = 0,
    id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  } = {}) {
    this.id = id;
    this.score = score;
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 28;
  }

  movePlayer(dir, amount) {
    if (typeof amount !== 'number' || Number.isNaN(amount)) return;

    switch (dir) {
      case 'up':
        this.y -= amount;
        break;
      case 'down':
        this.y += amount;
        break;
      case 'left':
        this.x -= amount;
        break;
      case 'right':
        this.x += amount;
        break;
      default:
        break;
    }
  }

  collision(item) {
    if (!item || typeof item.x !== 'number' || typeof item.y !== 'number') {
      return false;
    }

    const itemWidth = item.width || 16;
    const itemHeight = item.height || 16;

    return (
      this.x < item.x + itemWidth &&
      this.x + this.width > item.x &&
      this.y < item.y + itemHeight &&
      this.y + this.height > item.y
    );
  }

  calculateRank(players) {
    if (!Array.isArray(players) || players.length === 0) {
      return 'Rank: 1/1';
    }

    const sortedScores = players
      .map((p) => (typeof p.score === 'number' ? p.score : 0))
      .sort((a, b) => b - a);

    const currentRanking = sortedScores.indexOf(this.score) + 1;
    return `Rank: ${currentRanking}/${players.length}`;
  }
}

export default Player;