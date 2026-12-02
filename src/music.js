// Background music and ambience (placeholder: being written).
export class Music {
  constructor(game) { this.g = game; this.volume = +(localStorage.getItem('uiuc.music') ?? 0.5); }
  setVolume(v) { this.volume = v; localStorage.setItem('uiuc.music', v); }
  stinger(kind) {}
  update(dt) {}
}
