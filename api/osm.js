// Proxy de OpenStreetMap (Overpass) para el entorno de cada circuito.
// Uso: /api/osm?lat=<lat>&lon=<lon>. Devuelve {ways: [[tipo, [[lat,lon],...], altura?], ...]} y se cachea 30 días.
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

function query(lat, lon, ping) {
  const dl = 0.027, dn = 0.027 / Math.cos(lat * Math.PI / 180);
  const bb = `(${(lat - dl).toFixed(4)},${(lon - dn).toFixed(4)},${(+lat + dl).toFixed(4)},${(+lon + dn).toFixed(4)})`;
  if (ping) return `[out:json][timeout:10];way["highway"="raceway"]${bb};out ids;`;
  return `[out:json][timeout:25];(way["highway"="raceway"]${bb};way["building"]${bb};way["leisure"~"stadium|grandstand"]${bb};way["natural"="water"]${bb};way["natural"="wood"]${bb};way["landuse"="forest"]${bb};);out geom;`;
}
async function ask(url, body, ms) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    // GET con la consulta en la URL: algunos servidores rechazan POST desde la nube
    const r = await fetch(url + '?' + body, { signal: ctl.signal, headers: { accept: '*/*', 'user-agent': 'Mozilla/5.0 (compatible; rebufo-3d/1.0; +https://rebufo-beta.vercel.app)' } });
    if (!r.ok) throw new Error(url.split('/')[2] + ' ' + r.status + ' ' + (await r.text()).slice(0, 80).replace(/\s+/g, ' '));
    return await r.json();
  } finally { clearTimeout(to); }
}
function compact(j) {
  const out = [];
  for (const e of j.elements || []) {
    if (e.type !== 'way' || !e.geometry || e.geometry.length < 2) continue;
    const t = e.tags || {}, c = e.geometry.map(p => [+p.lat.toFixed(6), +p.lon.toFixed(6)]);
    let k = null, h = 0;
    if (t.highway === 'raceway') k = 'race';
    else if (t.building === 'grandstand' || /stadium|grandstand/.test(t.leisure || '')) k = 'stand';
    else if (t.building) k = 'bld';
    else if (t.natural === 'water') k = 'water';
    else if (t.natural === 'wood' || t.landuse === 'forest') k = 'wood';
    if (!k) continue;
    if (t.height) h = parseFloat(t.height) || 0; else if (t['building:levels']) h = (parseFloat(t['building:levels']) || 0) * 3.2;
    out.push(h ? [k, c, Math.round(h)] : [k, c]);
  }
  return { ways: out };
}

export default async function handler(req, res) {
  const lat = +req.query.lat, lon = +req.query.lon;
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    res.status(400).json({ error: 'lat y lon inválidos' });
    return;
  }
  const ping = req.query.ping === '1';
  const body = 'data=' + encodeURIComponent(query(lat, lon, ping));
  try {
    // se consulta a todos los servidores a la vez y gana el primero que responda bien
    const j = await Promise.any(SERVERS.map(u => ask(u, body, ping ? 20000 : 50000)));
    res.setHeader('cache-control', ping ? 'no-store' : 's-maxage=2592000, stale-while-revalidate=2592000');
    res.status(200).json(ping ? { ok: true, n: (j.elements || []).length } : compact(j));
  } catch (e) {
    const detail = e && e.errors ? e.errors.map(x => String(x && x.message || x)).join(' | ') : String(e && e.message || e);
    res.setHeader('cache-control', 'no-store');
    res.status(502).json({ error: 'Overpass no respondió', detail: detail.slice(0, 400) });
  }
}
