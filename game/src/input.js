// input.js — keyboard and mouse, translated into the game's verbs.
//
// The canvas is a fixed 1280×800 stage scaled by CSS; every pointer
// position is mapped back into stage coordinates here, so the rest of
// the game never thinks about the window's size. main.js supplies the
// hooks: press/release (cast, strike, and holding to reel), a click
// point for the immediate-mode buttons, and raw key codes.

import { WIDTH, HEIGHT } from "./config.js";

export class Input {
  constructor(canvas, hooks) {
    this.hooks = hooks;
    this.held = false;
    const toStage = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    canvas.addEventListener("mousedown", (event) => {
      const p = toStage(event);
      this.held = true;
      hooks.press(p.x, p.y);
    });
    window.addEventListener("mouseup", () => {
      if (this.held) {
        this.held = false;
        hooks.release();
      }
    });
    canvas.addEventListener("mousemove", (event) => {
      const p = toStage(event);
      hooks.hover(p.x, p.y);
    });
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return;
      if (event.code === "Space") {
        event.preventDefault();
        this.held = true;
        hooks.press(null, null);
      }
      hooks.key(event.code, true);
    });
    window.addEventListener("keyup", (event) => {
      if (event.code === "Space") {
        this.held = false;
        hooks.release();
      }
      hooks.key(event.code, false);
    });
    canvas.addEventListener("touchstart", (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      const p = toStage(touch);
      this.held = true;
      hooks.press(p.x, p.y);
    }, { passive: false });
    canvas.addEventListener("touchend", (event) => {
      event.preventDefault();
      this.held = false;
      hooks.release();
    }, { passive: false });
  }
}
