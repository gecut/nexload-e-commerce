export type HatFrameMix = {
  from: number;
  to: number;
  /** Share of `to` in the picture, from 0 to 1. */
  mix: number;
};

export const hatFrameCount = 108;

/**
 * The frames are a 144-frame clip without every fourth frame: the export kept 0, 1, 3, 4, 5, 7
 * and so on. Playing them one per step makes the hat speed up at every gap, so each frame keeps
 * its moment in the source clip.
 */
export const hatFrameTime = (index: number) => index + Math.floor((index + 1) / 3);

export const hatTimelineEnd = hatFrameTime(hatFrameCount - 1);

/** Frames further apart than one dropped frame would show the hat twice when mixed. */
const maxMixedGap = 2;

/** The two loaded frames around a moment; `frames` holds the loaded indexes in ascending order. */
export function hatFrameMix(
  frames: readonly number[],
  time: number,
): HatFrameMix | null {
  const last = frames.at(-1);

  if (last === undefined) return null;

  const position = frames.findIndex((index) => hatFrameTime(index) >= time);
  const to = position === -1 ? last : (frames[position] ?? last);
  const from = position > 0 ? (frames[position - 1] ?? to) : to;
  const gap = hatFrameTime(to) - hatFrameTime(from);

  if (gap === 0 || hatFrameTime(to) === time) return { from: to, to, mix: 0 };

  const mix = (time - hatFrameTime(from)) / gap;

  if (gap > maxMixedGap) {
    const closest = mix < 0.5 ? from : to;

    return { from: closest, to: closest, mix: 0 };
  }

  return { from, to, mix };
}

/** The moment of the loaded frame closest to `time`: the hat rests there, on an unmixed frame. */
export function nearestHatFrameTime(frames: readonly number[], time: number) {
  const around = hatFrameMix(frames, time);

  if (!around) return time;

  return hatFrameTime(around.mix < 0.5 ? around.from : around.to);
}
