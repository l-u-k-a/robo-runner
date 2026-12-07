import { describe, expect, it } from "vitest";
import { Input } from "../src/core/input";

describe("Input", () => {
  it("presses are held until released, and taken once", () => {
    const i = new Input();
    i.press("ArrowLeft");
    expect(i.isDown("ArrowLeft")).toBe(true);
    expect(i.take("ArrowLeft")).toBe(true);
    expect(i.take("ArrowLeft")).toBe(false);
    expect(i.isDown("ArrowLeft")).toBe(true);
    i.release("ArrowLeft");
    expect(i.isDown("ArrowLeft")).toBe(false);
  });
  it("releaseAll lets go of everything held (a lost finger must not leave the robot running)", () => {
    const i = new Input();
    i.press("ArrowRight");
    i.press("KeyZ");
    i.releaseAll();
    expect(i.isDown("ArrowRight", "KeyZ")).toBe(false);
  });
  it("starts in keyboard mode", () => {
    expect(new Input().mode).toBe("keyboard");
  });
});
