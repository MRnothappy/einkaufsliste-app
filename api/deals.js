export default async function handler(req, res) {
  const { plz } = req.query;
  if (!plz || !/^\d{5}$/.test(plz)) {
    return res.status(400).json({ error: 'Ungültige PLZ' });
  }

  const STORES = [
    { appName: 'ALDI Süd', query: 'aldi-sued', match: 'aldi' },
    { appName: 'HIT', query: 'hit', match: 'hit' },
    { appName: 'Edeka', query: 'edeka', match: 'edeka' },
    { appName: 'Netto', query: 'netto-marken-discount', match: 'netto' },
    { appName: 'Rewe', query: 'rewe', match: 'rewe' },
  ];

  const foundDeals = [];

  for (const store of STORES) {
    try {
      // Nutzt die öffentliche KaufDA / Bonial-Schnittstelle für lokale Angebote nach PLZ
      const url = `https://bonial.biz{encodeURIComponent(
        store.appName
      )}&postalCode=${plz}&limit=150`;

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          Accept: 'application/json',
        },
      });

      if (!response.ok) continue;
      const data = await response.json();
      const items = data.content || data.results || data.offers || [];

      for (const item of items) {
        const publisher = (
          item.publisher?.name ||
          item.advertiserName ||
          item.storeName ||
          ''
        ).toLowerCase();

        if (publisher && !publisher.includes(store.match)) continue;

        const title = item.title || item.name || item.productName || '';
        const rawPrice = item.price || item.currentPrice || item.priceFormatted || '';
        const price =
          typeof rawPrice === 'number'
            ? `${rawPrice.toFixed(2).replace('.', ',')} €`
            : String(rawPrice);

        if (title && price) {
          foundDeals.push({
            store_name: store.appName,
            product_name: title.trim(),
            price: price.includes('€') ? price : `${price} €`,
          });
        }
      }
    } catch (e) {
      console.error(`Fehler bei ${store.appName}:`, e);
    }
  }

  res.status(200).json({ deals: foundDeals });
}
