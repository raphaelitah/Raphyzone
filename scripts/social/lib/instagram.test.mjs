// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { postWhenAvailable } from './instagram.mjs';

const reply = (json, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => json });
const notReady = reply({ error: { message: 'Media ID is not available' } }, false);
const run = () => postWhenAvailable('/me/media_publish', 't', {}, { tries: 3, delayMs: 0 });

describe('postWhenAvailable', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('retries until the media is available', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(notReady).mockResolvedValue(reply({ id: '1' }));
    vi.stubGlobal('fetch', fetch);
    await expect(run()).resolves.toEqual({ id: '1' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('gives up after the last try', async () => {
    const fetch = vi.fn().mockResolvedValue(notReady);
    vi.stubGlobal('fetch', fetch);
    await expect(run()).rejects.toThrow('Media ID is not available');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not retry other errors', async () => {
    const fetch = vi.fn().mockResolvedValue(reply({ error: { message: 'Invalid token' } }, false));
    vi.stubGlobal('fetch', fetch);
    await expect(run()).rejects.toThrow('Invalid token');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
