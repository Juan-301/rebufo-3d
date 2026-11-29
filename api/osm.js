// Proxy de OpenStreetMap (Overpass) para el entorno de cada circuito.
// Uso: /api/osm?lat=<lat>&lon=<lon>. Devuelve {ways: [[tipo, [[lat,lon],...], altura?], ...]} y se cachea 30 días.
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

function query(lat, lon) {
  const a = r => `(around:${r},${lat},${lon})`;
  return `[out:json][timeout:50];(way["highway"="raceway"]${a(3200)};way["building"]${a(2200)};way["leisure"~"stadium|grandstand"]${a(2600)};way["natural"="water"]${a(2600)};way["natural"="wood"]${a(2600)};way["landuse"="forest"]${a(2600)};);out geom;`;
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
  const body = 'data=' + encodeURIComponent(query(lat.toFixed(4), lon.toFixed(4)));
  let last = '';
  for (const url of SERVERS) {
    try {
      const r = await fetch(url, { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'rebufo-3d (+https://rebufo-beta.vercel.app)' } });
      if (!r.ok) { last = url + ' ' + r.status; continue; }
      const data = compact(await r.json());
      res.setHeader('cache-control', 's-maxage=2592000, stale-while-revalidate=2592000');
      res.status(200).json(data);
      return;
    } catch (e) { last = url + ' ' + (e && e.message); }
  }
  res.setHeader('cache-control', 'no-store');
  res.status(502).json({ error: 'Overpass no respondió', detail: last });
}
