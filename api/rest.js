// Vercel function (Tokyo): proxies Binance Futures public REST. kind = klines | oi | price
module.exports = async (req, res) => {
  const { kind = 'klines', symbol = 'BULLAUSDT' } = req.query;
  if (!/^[A-Z0-9]{3,20}$/.test(symbol)) return res.status(400).json({ error: 'bad symbol' });
  const path = {
    oi: `openInterest?symbol=${symbol}`,
    price: `ticker/price?symbol=${symbol}`
  }[kind] || `klines?symbol=${symbol}&interval=1m&limit=300`;
  try {
    const r = await fetch(`https://fapi.binance.com/fapi/v1/${path}`, { signal: AbortSignal.timeout(6000) });
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', kind === 'price' ? 's-maxage=1' : 's-maxage=5, stale-while-revalidate=10');
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({ error: String(e) });
  }
};
