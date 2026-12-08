// Reads a PUBLIC MyAnimeList list with the official API. Needs MAL_CLIENT_ID in Vercel.
module.exports = async (req, res) => {
  const send = (code, body) => res.status(code).json(body);
  const user = String(req.query.user || '');
  const type = req.query.type === 'manga' ? 'manga' : 'anime';
  if (!/^[A-Za-z0-9_-]{2,16}$/.test(user)) return send(400, { error: 'That is not a valid MAL username.' });
  const key = process.env.MAL_CLIENT_ID;
  if (!key) return send(503, { error: 'MyAnimeList is not set up on this site yet. Use your export file instead.' });
  let url = `https://api.myanimelist.net/v2/users/${user}/${type}list?fields=list_status&limit=1000&nsfw=true`;
  const items = [];
  try {
    for (let page = 0; url && page < 10; page++) {
      const r = await fetch(url, { headers: { 'X-MAL-CLIENT-ID': key } });
      if (r.status === 404) return send(404, { error: 'MAL user not found.' });
      if (r.status === 403) return send(403, { error: 'That MAL list is private.' });
      if (!r.ok) return send(502, { error: 'MyAnimeList did not respond. Try again soon.' });
      const j = await r.json();
      for (const d of j.data) items.push({ id: d.node.id, s: d.list_status });
      url = j.paging && j.paging.next;
      if (url && !url.startsWith('https://api.myanimelist.net/')) url = null;
    }
  } catch (e) {
    return send(502, { error: 'Could not reach MyAnimeList.' });
  }
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=600');
  return send(200, { items });
};
