import { describe, expect, it } from 'vitest';
import { InputController } from './input';

describe('InputController reset signaling', () => {
  it('keeps reset sequence durable after the one-read reset pulse clears', () => {
    const target = new EventTarget() as unknown as Window;
    const controller = new InputController(target);

    controller.requestReset();
    const first = controller.read();
    expect(first.reset).toBe(true);
    expect(first.resetSequence).toBe(1);

    const following = controller.read();
    expect(following.reset).toBe(false);
    expect(following.resetSequence).toBe(1);

    controller.requestReset();
    const secondReset = controller.read();
    expect(secondReset.reset).toBe(true);
    expect(secondReset.resetSequence).toBe(2);

    controller.dispose();
  });
});
