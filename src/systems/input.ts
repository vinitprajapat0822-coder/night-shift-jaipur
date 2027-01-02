export interface InputSnapshot {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  nitro: boolean;
  cameraNext: boolean;
}

const EMPTY_INPUT: InputSnapshot = {
  throttle: 0,
  brake: 0,
  steer: 0,
  handbrake: false,
  nitro: false,
  cameraNext: false,
};

export class InputController {
  private pressed = new Set<string>();

  constructor(private readonly target: Window = window) {
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
    this.target.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    this.pressed.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private onBlur = (): void => {
    this.pressed.clear();
  };

  read(): InputSnapshot {
    const gamepad = navigator.getGamepads?.()[0];
    const keyboardSteer =
      Number(this.pressed.has('KeyD') || this.pressed.has('ArrowRight')) -
      Number(this.pressed.has('KeyA') || this.pressed.has('ArrowLeft'));
    const stickSteer = gamepad?.axes[0] ?? 0;

    return {
      throttle: Number(
        this.pressed.has('KeyW') ||
        this.pressed.has('ArrowUp') ||
        Boolean(gamepad?.buttons[7]?.pressed),
      ),
      brake: Number(
        this.pressed.has('KeyS') ||
        this.pressed.has('ArrowDown') ||
        Boolean(gamepad?.buttons[6]?.pressed),
      ),
      steer: Math.abs(stickSteer) > 0.12 ? stickSteer : keyboardSteer,
      handbrake: this.pressed.has('Space'),
      nitro:
        this.pressed.has('ShiftLeft') ||
        this.pressed.has('ShiftRight') ||
        Boolean(gamepad?.buttons[0]?.pressed),
      cameraNext: this.pressed.has('KeyC'),
    };
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.pressed.clear();
  }
}

export const EMPTY_INPUT_SNAPSHOT = EMPTY_INPUT;
