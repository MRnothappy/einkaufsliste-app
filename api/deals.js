export default async function handler(req, res) {
  const { plz } = req.query;
  if (!plz || !/^\d{5}$/.test(plz)) {
    return res.status(400).json({ error: 'Ungültige PLZ' });
  }

  const STORES = [
    { appName: 'ALDI Süd', slug: 'aldi-sued' },
    { appName: 'HIT', slug: 'hit' },
    { appName: 'Edeka', slug: 'edeka' },
    { appName: 'Netto', slug: 'netto-marken-discount' },
    { appName: 'Rewe', slug: 'rewe' },
  ];

  const foundDeals = [];

  for (const store of STORES) {
    try {
      // Ruft die öffentliche Angebotsseite für die jeweilige PLZ ab
      const url = `https://meinprospekt.de{store.slug}&postalCode=${plz}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'de-DE,de;q=0.9',
        },
      });

      if (!response.ok) continue;
      const html = await response.text();

      // Extrahiert eingebettete JSON-Angebotsdaten (Next.js / Apollo State) aus der Webseite
      const jsonMatches = html.matchAll(/"name":"([^"]{3,80})","price":(\d+(?:\.\d+)?)/g);
      const seen = new Set();

      for (const m of jsonMatches) {
        const productName = m[1].trim();
        const priceNum = parseFloat(m[2]);
        // Filtert Laden-Namen selbst heraus und übernimmt nur echte Produkte mit Preis
        if (
          priceNum > 0 &&
          priceNum < 500 &&
          !productName.toLowerCase().includes('prospekt') &&
          !seen.has(productName)
        ) {
          seen.add(productName);
          foundDeals.push({
            store_name: store.appName,
            product_name: productName,
            price: `${priceNum.toFixed(2).replace('.', ',')} €`,
          });
        }
      }
    } catch (e) {
      console.error(`Fehler bei ${store.appName}:`, e);
    }
  }

  res.status(200).json({ deals: foundDeals });
}

