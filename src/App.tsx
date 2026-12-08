import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

interface Item {
  id: string;
  name: string;
  category: string;
  is_checked: boolean;
}

interface Deal {
  store_name: string;
  product_name: string;
  price: string;
}

const CATEGORIES = ['Obst & Gemüse', 'Kühlregal', 'Trockensortiment', 'Drogerie', 'Sonstiges'];
const STORES = ['Alle', 'ALDI Süd', 'HIT', 'Edeka', 'Netto', 'Rewe'];

const STORE_QUERIES = [
  { appName: 'ALDI Süd', query: 'aldi-sued', match: 'aldi' },
  { appName: 'HIT', query: 'hit', match: 'hit' },
  { appName: 'Edeka', query: 'edeka', match: 'edeka' },
  { appName: 'Netto', query: 'netto-marken-discount', match: 'netto' },
  { appName: 'Rewe', query: 'rewe', match: 'rewe' },
];

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [selectedStore, setSelectedStore] = useState('Alle');
  const [zipCode, setZipCode] = useState(() => localStorage.getItem('user_zip') || '56068');
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [dealStatus, setDealStatus] = useState('');

  useEffect(() => {
    fetchItems();

    const channel = supabase
      .channel('shopping_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_items' }, () => {
        fetchItems();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Lädt automatisch die Angebote, sobald eine gültige 5-stellige PLZ eingegeben wird
  useEffect(() => {
    if (/^\d{5}$/.test(zipCode)) {
      localStorage.setItem('user_zip', zipCode);
      fetchLiveDeals(zipCode);
    }
  }, [zipCode]);

  async function fetchItems() {
    const { data } = await supabase
      .from('shopping_items')
      .select('*')
      .order('created_at', { ascending: true });
    if (data) setItems(data);
  }

  async function fetchLiveDeals(plz: string) {
    setLoadingDeals(true);
    setDealStatus('Suche aktuelle Angebote...');
    const foundDeals: Deal[] = [];

    for (const store of STORE_QUERIES) {
      try {
        const url = `https://marktguru.de{store.query}&zipCode=${plz}`;
        const res = await fetch(url, {
          headers: {
            'x-clientkey': 'rW+6n+6/1k6/9f6/9f6/9f6/9f6/9f6/9f6/9f6/9f6=',
            'x-apikey': '8Kk+6n+6/1k6/9f6/9f6/9f6/9f6/9f6/9f6/9f6/9f6=',
          },
        });
        if (!res.ok) continue;

        const data = await res.json();
        for (const item of data.results || []) {
          const advertiser = (item.advertiser?.name || '').toLowerCase();
          if (!advertiser.includes(store.match)) continue;

          const brand = item.brand?.name ? `${item.brand.name} ` : '';
          const product = item.product?.name || item.description || '';
          const fullName = `${brand}${product}`.trim();
          const price = item.price ? `${item.price.toFixed(2).replace('.', ',')} €` : '';

          if (fullName && price) {
            foundDeals.push({
              store_name: store.appName,
              product_name: fullName,
              price,
            });
          }
        }
      } catch {
        // Ignoriert Fehler einzelner Märkte
      }
    }

    setDeals(foundDeals);
    setLoadingDeals(false);
    setDealStatus(
      foundDeals.length > 0
        ? `${foundDeals.length} Angebote für PLZ ${plz} geladen`
        : `Keine Online-Angebote für PLZ ${plz} abrufbar`
    );
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await supabase.from('shopping_items').insert([{ name: newName.trim(), category: newCategory }]);
    setNewName('');
  }

  async function toggleItem(id: string, currentStatus: boolean) {
    await supabase.from('shopping_items').update({ is_checked: !currentStatus }).eq('id', id);
  }

  async function deleteChecked() {
    await supabase.from('shopping_items').delete().eq('is_checked', true);
  }

  function getDealForItem(itemName: string): Deal | undefined {
    if (selectedStore === 'Alle') return undefined;
    const searchWords = itemName
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    return deals.find((d) => {
      if (d.store_name.toLowerCase() !== selectedStore.toLowerCase()) return false;
      const dealName = d.product_name.toLowerCase();
      return searchWords.some((word) => dealName.includes(word));
    });
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <h2>🛒 Unsere Einkaufsliste</h2>

      {/* PLZ & Laden-Auswahl (Einkaufsmodus) */}
      <div style={{ marginBottom: '20px', padding: '12px', background: '#f0f4f8', borderRadius: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <label style={{ fontWeight: 'bold', fontSize: '14px' }}>
            PLZ:{' '}
            <input
              type="text"
              maxLength={5}
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
              style={{ width: '65px', padding: '4px 6px', borderRadius: '4px', border: '1px solid #94a3b8', fontWeight: 'bold' }}
            />
          </label>
          <span style={{ fontSize: '12px', color: '#475569' }}>
            {loadingDeals ? '⏳ Lädt...' : dealStatus}
          </span>
        </div>

        <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '6px', fontSize: '14px' }}>
          Wo kaufst du gerade ein?
        </label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {STORES.map((store) => (
            <button
              key={store}
              onClick={() => setSelectedStore(store)}
              style={{
                padding: '8px 12px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: selectedStore === store ? '#2563eb' : '#cbd5e1',
                color: selectedStore === store ? 'white' : 'black',
                fontWeight: 'bold',
              }}
            >
              {store}
            </button>
          ))}
        </div>
      </div>

      {/* Neues Produkt hinzufügen */}
      <form onSubmit={addItem} style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Produkt (z. B. Joghurt)..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
        />
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <button type="submit" style={{ padding: '10px 15px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          +
        </button>
      </form>

      {/* Liste gruppiert nach Kategorien */}
      {CATEGORIES.map((category) => {
        const categoryItems = items.filter((item) => item.category === category);
        if (categoryItems.length === 0) return null;

        return (
          <div key={category} style={{ marginBottom: '20px' }}>
            <h3 style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: '4px', color: '#475569' }}>
              {category}
            </h3>
            {categoryItems.map((item) => {
              const deal = getDealForItem(item.name);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id, item.is_checked)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px',
                    margin: '6px 0',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: deal ? '#fef08a' : '#f8fafc',
                    border: deal ? '2px solid #eab308' : '1px solid #e2e8f0',
                    textDecoration: item.is_checked ? 'line-through' : 'none',
                    opacity: item.is_checked ? 0.5 : 1,
                    gap: '10px',
                  }}
                >
                  <span>{item.name}</span>
                  {deal && (
                    <span style={{ background: '#eab308', color: '#000', padding: '4px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', textAlign: 'right' }}>
                      🔥 {deal.product_name}: {deal.price}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Abgehakte löschen */}
      {items.some((i) => i.is_checked) && (
        <button
          onClick={deleteChecked}
          style={{ width: '100%', padding: '10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', marginTop: '10px' }}
        >
          Erledigte Einträge löschen
        </button>
      )}
    </div>
  );
}


