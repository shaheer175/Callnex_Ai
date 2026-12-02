/*
 * Runs before every request. www.callnexai.com -> https://callnexai.com (301, same path and query),
 * so search engines see one canonical host. callnex-ai.pages.dev and previews are left alone.
 */
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === 'www.callnexai.com') {
    url.hostname = 'callnexai.com';
    url.protocol = 'https:';
    return new Response(null, { status: 301, headers: { Location: url.toString(), 'Cache-Control': 'public, max-age=3600' } });
  }
  return next();
}
