export interface InputSnapshot {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  cameraNext: boolean;
  reset: boolean;
  resetSequence: number;
}

export type VirtualControl = 'throttle' | 'brake' | 'left' | 'right' | 'handbrake';

const EMPTY_INPUT: InputSnapshot = {
  throttle: 0,
  brake: 0,
  steer: 0,
  handbrake: false,
  cameraNext: false,
  reset: false,
  resetSequence: 0,
};

const CONTROLLED_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyC', 'KeyR',
]);

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export class InputController {
  private readonly pressed = new Set<string>();
  private readonly virtual = new Set<VirtualControl>();
  private resetRequested = false;
  private resetSequence = 0;
  private cameraRequested = false;
  private previousResetKey = false;
  private previousCameraKey = false;

  constructor(private readonly target: Window = window) {
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
    this.target.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    const isInteractiveUi =
      target instanceof HTMLElement &&
      Boolean(target.closest('button, input, select, textarea, [contenteditable="true"]'));
    if (CONTROLLED_KEYS.has(event.code) && !isInteractiveUi) event.preventDefault();
    this.pressed.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private onBlur = (): void => {
    this.pressed.clear();
    this.virtual.clear();
    this.previousResetKey = false;
    this.previousCameraKey = false;
  };

  setVirtualControl(control: VirtualControl, active: boolean): void {
    if (active) this.virtual.add(control);
    else this.virtual.delete(control);
  }

  requestReset(): void {
    this.resetSequence += 1;
    this.resetRequested = true;
  }

  requestCameraChange(): void {
    this.cameraRequested = true;
  }

  read(): InputSnapshot {
    const gamepad = typeof navigator !== 'undefined' ? navigator.getGamepads?.()[0] : null;
    const keyboardSteer =
      Number(this.pressed.has('KeyD') || this.pressed.has('ArrowRight')) -
      Number(this.pressed.has('KeyA') || this.pressed.has('ArrowLeft'));
    const virtualSteer = Number(this.virtual.has('right')) - Number(this.virtual.has('left'));
    const stickSteer = gamepad?.axes[0] ?? 0;
    const resetKey = this.pressed.has('KeyR');
    const keyboardReset = resetKey && !this.previousResetKey;
    if (keyboardReset) this.resetSequence += 1;
    const cameraKey = this.pressed.has('KeyC');

    const snapshot: InputSnapshot = {
      throttle: Number(
        this.pressed.has('KeyW') ||
        this.pressed.has('ArrowUp') ||
        this.virtual.has('throttle') ||
        Boolean(gamepad?.buttons[7]?.pressed),
      ),
      brake: Number(
        this.pressed.has('KeyS') ||
        this.pressed.has('ArrowDown') ||
        this.virtual.has('brake') ||
        Boolean(gamepad?.buttons[6]?.pressed),
      ),
      steer: Math.abs(stickSteer) > 0.12
        ? clamp(stickSteer, -1, 1)
        : clamp(keyboardSteer + virtualSteer, -1, 1),
      handbrake:
        this.pressed.has('Space') ||
        this.virtual.has('handbrake') ||
        Boolean(gamepad?.buttons[0]?.pressed),
      cameraNext: this.cameraRequested || (cameraKey && !this.previousCameraKey),
      reset: this.resetRequested || keyboardReset,
      resetSequence: this.resetSequence,
    };

    this.cameraRequested = false;
    this.resetRequested = false;
    this.previousCameraKey = cameraKey;
    this.previousResetKey = resetKey;
    return snapshot;
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.pressed.clear();
    this.virtual.clear();
  }
}

export const EMPTY_INPUT_SNAPSHOT = EMPTY_INPUT;
