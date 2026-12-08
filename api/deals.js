export default async function handler(req, res) {
const { plz } = req.query;
const apiKey = process.env.GEMINI_API_KEY;
if (!plz) return res.status(400).json({ error: 'PLZ fehlt' });
if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY fehlt in Vercel' });
const prompt = `Suche die aktuellen Supermarkt-Angebote dieser Woche fuer die Postleitzahl ${plz} in Deutschland fuer diese 5 Maerkte: ALDI Sued, HIT, Edeka, Netto, Rewe. Antworte ausschliesslich mit einer reinen JSON-Liste ohne Erklaerungen im Format: [{"store_name": "Rewe", "product_name": "Produktname", "price": "1,99 EUR"}]`;
