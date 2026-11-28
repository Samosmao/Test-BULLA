// Vercel serverless function: proxies Binance Futures public REST (klines, open interest).
// Runs in Tokyo (see vercel.json) because Binance Futures returns HTTP 451 for US IPs.
module.exports = async (req, res) => {
  const { kind = 'klines', symbol = 'BULLAUSDT' } = req.query;
  if (!/^[A-Z0-9]{3,20}$/.test(symbol)) return res.status(400).json({ error: 'bad symbol' });
  const url = kind === 'oi'
    ? `https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`
    : `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=1m&limit=120`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({ error: String(e) });
  }
};
