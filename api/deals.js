export default async function handler(req, res) {
const { plz } = req.query;
const apiKey = process.env.GEMINI_API_KEY;
if (!plz || !/^\d{5}$/.test(plz)) {
return res.status(400).json({ error: 'Ungueltige PLZ' });
}
if (!apiKey) {
return res.status(500).json({ error: 'GEMINI_API_KEY fehlt' });
}
const prompt = Suche im Internet nach den aktuell gültigen Supermarkt-Prospekt-Angeboten für diese Woche in Deutschland für die Postleitzahl ${plz} für folgende 5 Märkte: ALDI Süd, HIT, Edeka, Netto, Rewe. Liste möglichst viele konkrete Lebensmittel- und Drogerie-Angebote mit Produktname und Angebotspreis auf. Antworte ausschließlich mit einem gültigen JSON-Array ohne Markdown-Blöcke in diesem exakten Format: [{"store_name": "Rewe", "product_name": "Kerrygold Extra Butter", "price": "1,79 €"}];
