import { WindowEnum } from '@solncebro/cryptoquant-sdk';

const MILLISECONDS_PER_HOUR = 3_600_000;
const MILLISECONDS_PER_DAY = 86_400_000;

const windowList = [WindowEnum.Day] as const;

const windowMillisecondsByWindow: Record<string, number> = {
  [WindowEnum.Day]: MILLISECONDS_PER_DAY,
  [WindowEnum.Hour]: MILLISECONDS_PER_HOUR,
};

function getWindowMilliseconds(window: WindowEnum): number {
  const milliseconds = windowMillisecondsByWindow[window];

  if (milliseconds === undefined) {
    throw new Error(`No millisecond step configured for window "${window}"`);
  }

  return milliseconds;
}

export { MILLISECONDS_PER_DAY, windowList, getWindowMilliseconds };
