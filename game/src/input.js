// Keyboard and pointer input for Turkey Run.
// One clear job: turn keys and clicks into edge-triggered game actions.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.jumpQueued = false;
    this.jumpHeld = false;
    this.slideHeld = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.anyQueued = false;
    this.pointerQueued = false;
    this.onKeyDown = (event) => this.handleKey(event, true);
    this.onKeyUp = (event) => this.handleKey(event, false);
    this.onPointerDown = (event) => {
      event.preventDefault();
      this.pointerQueued = true;
      this.anyQueued = true;
      this.jumpQueued = true;
      this.jumpHeld = true;
    };
    this.onPointerUp = () => {
      this.jumpHeld = false;
    };
    this.onBlur = () => {
      this.keys.clear();
      this.jumpHeld = false;
      this.slideHeld = false;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('blur', this.onBlur);
  }

  handleKey(event, down) {
    const code = event.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyP', 'KeyM', 'KeyR', 'Escape', 'Enter'].includes(code)) {
      event.preventDefault();
    }
    if (down && event.repeat) return;
    if (down) this.keys.add(code);
    else this.keys.delete(code);
    if (!down) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') this.jumpHeld = false;
      if (code === 'ArrowDown' || code === 'KeyS') this.slideHeld = false;
      return;
    }
    this.anyQueued = true;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') {
      this.jumpQueued = true;
      this.jumpHeld = true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') this.slideHeld = true;
    if (code === 'KeyP' || code === 'Escape') this.pauseQueued = true;
    if (code === 'KeyM') this.muteQueued = true;
    if (code === 'KeyR') this.restartQueued = true;
  }

  consumeJump() {
    const v = this.jumpQueued;
    this.jumpQueued = false;
    return v;
  }

  consumePointer() {
    const v = this.pointerQueued;
    this.pointerQueued = false;
    return v;
  }

  consumePause() {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  consumeMute() {
    const v = this.muteQueued;
    this.muteQueued = false;
    return v;
  }

  consumeRestart() {
    const v = this.restartQueued;
    this.restartQueued = false;
    return v;
  }

  consumeAny() {
    const v = this.anyQueued;
    this.anyQueued = false;
    return v;
  }

  clearQueues() {
    this.jumpQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.anyQueued = false;
    this.pointerQueued = false;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
