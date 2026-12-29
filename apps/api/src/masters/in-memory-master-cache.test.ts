import { InMemoryMasterCache } from './in-memory-master-cache';

describe('InMemoryMasterCache', () => {
  it('serves the second read from the cache until it is invalidated', async () => {
    const cache = new InMemoryMasterCache();
    const load = jest.fn().mockResolvedValueOnce(['old']).mockResolvedValueOnce(['new']);
    await expect(cache.read('salts', load)).resolves.toEqual({ value: ['old'], status: 'MISS' });
    await expect(cache.read('salts', load)).resolves.toEqual({ value: ['old'], status: 'HIT' });
    await cache.invalidate('salts');
    await expect(cache.read('salts', load)).resolves.toEqual({ value: ['new'], status: 'MISS' });
  });

  it('does not keep a value that was read before an invalidation', async () => {
    const cache = new InMemoryMasterCache();
    await cache.read('salts', async () => {
      await cache.invalidate('salts');
      return ['stale'];
    });
    const next = await cache.read('salts', () => Promise.resolve(['fresh']));
    expect(next).toEqual({ value: ['fresh'], status: 'MISS' });
  });
});
