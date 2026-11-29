// Proxy de OpenF1 para que el navegador consulte el mismo dominio (sin problemas de CORS)
// Uso: /api/openf1?p=<endpoint y query de OpenF1>[&c=1]
// c=1 devuelve location y car_data en formato compacto {cols, rows} para que pesen ~6 veces menos.
const ALLOWED = /^(sessions|meetings|drivers|laps|position|location|intervals|car_data|stints|pit|race_control|weather|session_result|starting_grid)(\?|$)/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ms = d => { const t = Date.parse(String(d).replace(/(\.\d{3})\d+/, '$1')); return isFinite(t) ? t : null; };

function compact(endpoint, rows) {
  if (!Array.isArray(rows)) return rows;
  if (endpoint === 'location') {
    return { cols: ['t', 'x', 'y', 'z'], rows: rows.filter(r => r.x || r.y).map(r => [ms(r.date), r.x, r.y, r.z]).filter(r => r[0] !== null) };
  }
  if (endpoint === 'car_data') {
    return { cols: ['t', 'speed', 'throttle', 'brake', 'gear', 'rpm', 'drs'], rows: rows.map(r => [ms(r.date), r.speed, r.throttle, r.brake, r.n_gear, r.rpm, r.drs]).filter(r => r[0] !== null) };
  }
  return rows;
}

export default async function handler(req, res) {
  const p = String(req.query.p || '');
  if (!ALLOWED.test(p)) {
    res.status(400).json({ error: 'Endpoint no permitido' });
    return;
  }
  const endpoint = p.split('?')[0];
  let r = null, body = '';
  for (let a = 0; a < 3; a++) {
    try {
      r = await fetch('https://api.openf1.org/v1/' + p, {
        headers: { accept: 'application/json', 'user-agent': 'rebufo-3d (+https://rebufo-beta.vercel.app)' }
      });
      body = await r.text();
      if (r.status < 500) break;
    } catch (e) {
      r = null; body = String(e && e.message || e);
    }
    await sleep(700 * (a + 1));
  }
  if (!r) {
    res.status(502).json({ error: 'No se pudo contactar a OpenF1', detail: body.slice(0, 300) });
    return;
  }
  if (!r.ok) {
    res.setHeader('cache-control', 'no-store');
    res.status(r.status).json({ error: 'OpenF1 respondió ' + r.status, detail: body.slice(0, 300) });
    return;
  }
  // Las sesiones terminadas no cambian: caché larga en el CDN. La lista de sesiones, una hora.
  res.setHeader('cache-control', endpoint === 'sessions' ? 's-maxage=3600, stale-while-revalidate=86400' : 's-maxage=604800, stale-while-revalidate=2592000');
  res.setHeader('content-type', 'application/json');
  if (req.query.c === '1' && (endpoint === 'location' || endpoint === 'car_data')) {
    try { res.status(200).send(JSON.stringify(compact(endpoint, JSON.parse(body)))); return; } catch (e) { /* cae al cuerpo original */ }
  }
  res.status(200).send(body);
}
