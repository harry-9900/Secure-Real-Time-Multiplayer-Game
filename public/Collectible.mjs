class Collectible {
  constructor({
    x = 320,
    y = 140,
    value = 1,
    id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  } = {}) {
    this.id = id;
    this.value = value;
    this.x = x;
    this.y = y;
    this.width = 16;
    this.height = 16;
  }
}

export default Collectible;