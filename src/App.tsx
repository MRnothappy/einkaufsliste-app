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

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [selectedStore, setSelectedStore] = useState('Alle');

  useEffect(() => {
    fetchData();

    // Echtzeit-Listener: Aktualisiert die Liste sofort, wenn dein Partner etwas ändert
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

  async function fetchData() {
    await fetchItems();
    const { data: dealsData } = await supabase.from('store_deals').select('*');
    if (dealsData) setDeals(dealsData);
  }

  async function fetchItems() {
    const { data } = await supabase
      .from('shopping_items')
      .select('*')
      .order('created_at', { ascending: true });
    if (data) setItems(data);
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

  // Prüft, ob das Produkt im gewählten Laden im Angebot ist
  function getDealForItem(itemName: string): Deal | undefined {
    if (selectedStore === 'Alle') return undefined;
    return deals.find(
      (d) =>
        d.store_name.toLowerCase() === selectedStore.toLowerCase() &&
        itemName.toLowerCase().includes(d.product_name.toLowerCase())
    );
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <h2>🛒 Unsere Einkaufsliste</h2>

      {/* Laden-Auswahl (Einkaufsmodus) */}
      <div style={{ marginBottom: '20px', padding: '10px', background: '#f0f4f8', borderRadius: '8px' }}>
        <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>
          Wo kaufst du gerade ein?
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          {STORES.map((store) => (
            <button
              key={store}
              onClick={() => setSelectedStore(store)}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>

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
          placeholder="Produkt (z. B. Äpfel)..."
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
                  }}
                >
                  <span>{item.name}</span>
                  {deal && (
                    <span style={{ background: '#eab308', color: '#000', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                      🔥 Angebot: {deal.price}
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

