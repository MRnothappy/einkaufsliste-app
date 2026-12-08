import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

const STORES = [
  { name: 'ALDI Süd', url: 'https://supermarktcheck.de' },
  { name: 'HIT', url: 'https://supermarktcheck.de' },
  { name: 'Edeka', url: 'https://supermarktcheck.de' },
  { name: 'Netto', url: 'https://supermarktcheck.de' },
  { name: 'Rewe', url: 'https://supermarktcheck.de' }
];

async function scrapeDeals() {
  await supabase.from('store_deals').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  for (const store of STORES) {
    try {
      const response = await fetch(store.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const html = await response.text();

      const itemRegex = /<h3[^>]*>(.*?)<\/h3>[\s\S]*?(\d+[,.]\d{2})\s*€/g;
      let match;
      const deals = [];

      while ((match = itemRegex.exec(html)) !== null) {
        const cleanName = match[1].replace(/<[^>]+>/g, '').trim();
        const price = `${match[2]} €`;
        if (cleanName && deals.length < 150) {
          deals.push({
            store_name: store.name,
            product_name: cleanName,
            price: price
          });
        }
      }

      if (deals.length > 0) {
        await supabase.from('store_deals').insert(deals);
        console.log(`${store.name}: ${deals.length} Angebote gespeichert.`);
      }
    } catch (err) {
      console.error(`Fehler bei ${store.name}:`, err);
    }
  }
}

scrapeDeals();
