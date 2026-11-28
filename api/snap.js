// Vercel function (Tokyo): one-call snapshot of Binance Futures public data for polling when WebSocket is blocked.
module.exports = async (req, res) => {
  const { symbol = 'BULLAUSDT', full = '0' } = req.query;
  if (!/^[A-Z0-9]{3,20}$/.test(symbol)) return res.status(400).json({ error: 'bad symbol' });
  const B = 'https://fapi.binance.com/fapi/v1/';
  const g = p => fetch(B + p, { signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  try {
    const [tr, dp, tk, pi] = await Promise.all([
      g(`trades?symbol=${symbol}&limit=500`),
      g(`depth?symbol=${symbol}&limit=20`),
      full === '1' ? g(`ticker/24hr?symbol=${symbol}`) : null,
      full === '1' ? g(`premiumIndex?symbol=${symbol}`) : null
    ]);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ trades: tr.map(t => [t.id, t.price, t.qty, t.time, t.isBuyerMaker ? 1 : 0]), bids: dp.bids, asks: dp.asks, tk, pi });
  } catch (e) {
    res.status(/\b(418|429)\b/.test(e.message) ? 429 : 502).json({ error: String(e) });
  }
};
