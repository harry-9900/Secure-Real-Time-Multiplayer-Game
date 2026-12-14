class Collectible {
  constructor({
    x = 150,
    y = 150,
    value = 1,
    id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  } = {}) {
    this.id = id;
    this.value = value;
    this.x = x;
    this.y = y;
    this.width = 20;
    this.height = 20;
  }
}

export default Collectible;