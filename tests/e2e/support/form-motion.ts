import { expect, type Locator } from "@playwright/test";

// Sample rendered frames, not wall-clock delays after a Playwright click.
export async function watchFade(target: Locator) {
  await target.evaluate((element) => {
    const samples = new Set<number>();
    let frame: number;
    function sample() {
      const opacity = Number(getComputedStyle(element).opacity);
      if (opacity > 0 && opacity < 1) samples.add(opacity);
      frame = requestAnimationFrame(sample);
    }
    frame = requestAnimationFrame(sample);
    Object.assign(element, {
      finishSampling: async () => {
        await new Promise(requestAnimationFrame);
        await Promise.allSettled(element.getAnimations().map((a) => a.finished));
        cancelAnimationFrame(frame);
        return samples.size;
      },
    });
  });
  return async (motion: boolean) => {
    const frames = await target.evaluate((element) =>
      (element as HTMLElement & { finishSampling(): Promise<number> }).finishSampling(),
    );
    if (motion) expect(frames).toBeGreaterThan(1);
    else expect(frames).toBe(0);
  };
}
