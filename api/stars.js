const ITEMS = {
  ring:   { title: 'Перстень «Тяжёлая рука»', desc: 'Выбивает зуб с 2 ударов вместо 3', price: 35 },
  jaw:    { title: 'Крепкая челюсть', desc: '+2 к здоровью (7 ХП)', price: 25 },
  vip:    { title: 'VIP без рекламы', desc: 'Бесплатное Второе дыхание всегда', price: 50 },
  revive: { title: 'Второе дыхание', desc: 'Встать и продолжить бой', price: 15 }
};

module.exports = async function (req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const tgApi = `https://api.telegram.org/bot${process.env.BOT_TOKEN}`;

  try {
    // 1. Подтверждение оплаты (вебхук от Telegram)
    if (req.method === 'POST') {
      const update = typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : (req.body || {});
      if (update.pre_checkout_query) {
        await fetch(`${tgApi}/answerPreCheckoutQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pre_checkout_query_id: update.pre_checkout_query.id,
            ok: true
          })
        });
      }
      return res.status(200).send('OK');
    }

    // 2. Генерация ссылки на оплату Stars
    const itemKey = req.query && req.query.item;
    const item = ITEMS[itemKey];
    if (!item) {
      return res.status(400).json({ error: 'Unknown item: ' + itemKey });
    }

    const tgRes = await fetch(`${tgApi}/createInvoiceLink`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: item.title,
        description: item.desc,
        payload: itemKey,
        provider_token: '',
        currency: 'XTR',
        prices: [{ label: item.title, amount: item.price }]
      })
    });
    const data = await tgRes.json();
    return res.status(200).json({ url: data.result, error: data.description });
  } catch (e) {
    return res.status(200).json({ error: e.message });
  }
};
