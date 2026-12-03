/*
 * Tell Bing / Yandex / Seznam (IndexNow) that the site's URLs changed. Run after a production deploy:
 *   node scripts/indexnow.mjs
 * The key file public/a89fcb25d89ca0a4505843352503c94c.txt proves we own callnexai.com. Google does not use IndexNow (use Search Console).
 */
const HOST = 'callnexai.com';
const KEY = 'a89fcb25d89ca0a4505843352503c94c';
const res = await fetch(`https://${HOST}/sitemap-0.xml`);
const urlList = [...(await res.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: submitted ${urlList.length} URLs, HTTP ${r.status}`);
