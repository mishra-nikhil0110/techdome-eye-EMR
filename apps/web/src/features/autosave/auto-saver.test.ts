import { ApiRequestError } from '@/lib/api-client';
import { AutoSaver } from './auto-saver';
import type { SaveStatus } from './auto-saver';

const lastState = (onStatus: jest.Mock<SaveStatus, [SaveStatus]>) =>
  onStatus.mock.lastCall?.[0].state;

describe('AutoSaver', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('saves only the latest edit, within a second', async () => {
    const save = jest.fn().mockResolvedValue(1);
    const onStatus = jest.fn((status: SaveStatus) => status);
    const saver = new AutoSaver<string>(save, 0, onStatus);
    saver.queue('a');
    saver.queue('ab');
    await jest.advanceTimersByTimeAsync(1_000);
    expect(save.mock.calls).toEqual([['ab', 0]]);
    expect(lastState(onStatus)).toBe('saved');
  });

  it('uses the new version for an edit made while saving', async () => {
    const saver: AutoSaver<string> = new AutoSaver<string>(
      jest.fn().mockImplementation((value: string, version: number) => {
        seen.push([value, version]);
        if (value === 'a') {
          saver.queue('b');
        }
        return Promise.resolve(version + 1);
      }),
      4,
      jest.fn(),
    );
    const seen: [string, number][] = [];
    saver.queue('a');
    await expect(saver.flush()).resolves.toBe(true);
    expect(seen).toEqual([
      ['a', 4],
      ['b', 5],
    ]);
  });

  it('keeps the edit and retries when offline', async () => {
    const save = jest.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue(1);
    const onStatus = jest.fn((status: SaveStatus) => status);
    const saver = new AutoSaver<string>(save, 0, onStatus);
    saver.queue('a');
    await expect(saver.flush()).resolves.toBe(false);
    expect(lastState(onStatus)).toBe('offline');
    await jest.advanceTimersByTimeAsync(3_000);
    expect(lastState(onStatus)).toBe('saved');
  });

  it('stops and explains when the server refuses the edit', async () => {
    const refusal = new ApiRequestError('CONFLICT', 'Someone else changed this section');
    const onStatus = jest.fn((status: SaveStatus) => status);
    const save = jest.fn().mockRejectedValue(refusal);
    const saver = new AutoSaver<string>(save, 0, onStatus);
    saver.queue('a');
    await jest.advanceTimersByTimeAsync(10_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(onStatus).toHaveBeenLastCalledWith({ state: 'failed', message: refusal.message });
  });
});
