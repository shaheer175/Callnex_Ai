import { describe, it, expect } from 'vitest';
import { onRequest } from '../functions/_middleware.js';

describe('www redirect', () => {
  const next = async () => new Response('page');
  it('sends www to the apex domain with the same path', async () => {
    const r = await onRequest({ request: new Request('https://www.callnexai.com/packages?x=1'), next });
    expect(r.status).toBe(301);
    expect(r.headers.get('Location')).toBe('https://callnexai.com/packages?x=1');
  });
  it('leaves the apex and pages.dev alone', async () => {
    for (const u of ['https://callnexai.com/packages', 'https://callnex-ai.pages.dev/admin']) {
      expect(await (await onRequest({ request: new Request(u), next })).text()).toBe('page');
    }
  });
});
