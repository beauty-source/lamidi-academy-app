export const COURSES = [
  {
    id: 'aquafacial', name: 'Aquafacial', short: 'AQ', introVideo: 'c206c93f-1447-4ad7-bcfe-0dae229d2866', introTitle: 'Lamidi Aquafacial Intro',
    intro: 'Alle Grundlagen rund um das Aqua Facial Treatment, inklusive eigener Lamidibeauty Aqua Facial Maschine.',
    shop: 'https://lamidibeauty.de/products/aquafacial-schulung', price: '2.618 €',
    modules: [
      ['Grundlagen', ['Was ist Aquafacial?', 'Haut & Wirkstoffe', 'Hauttypen', 'Kontraindikationen']],
      ['Behandlungen', ['Hygiene-Check & Hygieneplan', 'Funktionsweise der Geräte', 'Aquafacial Lösungen', 'Behandlungsablauf']],
      ['Marketing', ['Kunden & Arbeitsplatz', 'Marketing & Preisgestaltung']],
      ['Training & Shop', ['Trainingsmaterialien']]
    ]
  },
  {
    id: 'microneedling', name: 'Microneedling', short: 'MN', introVideo: '2e3d650e-9754-4cd5-b546-ab4611a3079e', introTitle: 'Microneedling',
    intro: 'Alle wichtigen Techniken rund um das Microneedling, inklusive Pen, Serum, Nadeln und praxisnaher Anwendung.',
    shop: 'https://lamidibeauty.de/products/microneedling-schulung', price: '1.426,81 €',
    modules: [
      ['Grundlagen', ['Grundlagen des Microneedlings', 'Hautanalyse', 'Technische Grundlagen', 'Geeignete Seren']],
      ['Anwendung', ['Hygiene-Check & Hygieneplan', 'Behandlungsablauf', 'Anwendungsbereiche', 'Spezialanwendungen', 'Kopfhaut & Bart']],
      ['Marketing', ['Kunden & Arbeitsplatz', 'Marketing & Preisgestaltung']],
      ['Training & Shop', ['Trainingsmaterialien']]
    ]
  }
]

export const allChapters = (c) => c.modules.flatMap(([m, chs], mi) => chs.map((t, ci) => ({ mi, ci, title: t, module: m })))

export const SKIN_CHAPTERS = ['Haut & Wirkstoffe', 'Hauttypen', 'Hautanalyse', 'Grundlagen des Microneedlings', 'Was ist Aquafacial?']

export const LAYERS = [
  { name: 'Epidermis (Oberhaut)', short: 'Epidermis', h: 16,
    cap: 'radial-gradient(circle at 30% 40%, #b98a78 0 1.5px, transparent 2px) 0 0 / 22px 22px, radial-gradient(circle at 70% 70%, #c49684 0 1.2px, transparent 1.8px) 0 0 / 17px 17px, linear-gradient(135deg, #f6dccd, #ecc7b3)',
    front: 'linear-gradient(180deg, #f3d6c6 0 55%, #d9a58f 55% 75%, #8c5a4a 75% 100%)', side: 'linear-gradient(180deg, #e8c3b0 0 55%, #c9927c 55% 75%, #7a4d3f 75% 100%)', base: '#8c5a4a',
    text: 'Die oberste Schicht mit Hornschicht und Basalschicht. Hier arbeitet Aquafacial: Reinigung, sanftes Peeling und Absaugen von Talg und abgestorbenen Hautschüppchen.' },
  { name: 'Dermis (Lederhaut)', short: 'Dermis', h: 52,
    cap: 'repeating-radial-gradient(circle at 50% 50%, #e2a395 0 6px, #d68d7f 6px 9px)',
    front: 'radial-gradient(ellipse 7px 5px at 28% 60%, #9e2f35 0 70%, transparent 75%), radial-gradient(ellipse 6px 4px at 70% 38%, #3f5b8c 0 70%, transparent 75%), repeating-linear-gradient(170deg, #e7a99b 0 5px, #dc9585 5px 7px, #eab4a7 7px 11px)',
    side: 'radial-gradient(ellipse 6px 4px at 60% 55%, #8c2a30 0 70%, transparent 75%), repeating-linear-gradient(10deg, #d8988a 0 5px, #cc8476 5px 7px, #dea294 7px 11px)', base: '#c9806f',
    text: 'Mit Kollagen, Elastin, Blutgefäßen (rot und blau), Haarwurzeln und Talgdrüsen. Microneedling setzt hier Mikroreize, damit die Haut neues Kollagen bildet. Wirkstoffe und Feuchtigkeit unterstützen diese Schicht.' },
  { name: 'Subkutis (Unterhaut)', short: 'Subkutis', h: 36,
    cap: 'radial-gradient(circle, #f6e3a6 0 9px, #e2c77d 10px 11px, transparent 12px) 0 0 / 24px 24px, #edd38f',
    front: 'radial-gradient(circle, #f7e6ad 0 8px, #ddbf72 9px 10px, transparent 11px) 0 0 / 22px 20px, #e9cc84',
    side: 'radial-gradient(circle, #eedb9c 0 8px, #d3b466 9px 10px, transparent 11px) 0 0 / 22px 20px, #dfc078', base: '#cfae62',
    text: 'Fettgewebe als Polster und Wärmeschutz. Wird weder bei Aquafacial noch beim Microneedling erreicht.' }
]

export const FQ = [
  { q: 'Wie fühlt sich die Haut am Nachmittag an?', opts: ['Spannt, wirkt matt', 'Glänzt überall', 'Glänzt nur in der T-Zone', 'Ausgeglichen'] },
  { q: 'Was stört die Kundin am meisten?', opts: ['Unreinheiten & Poren', 'Fältchen & Spannkraft', 'Pigmentflecken', 'Rötungen', 'Feuchtigkeitsmangel'] },
  { q: 'Reagiert die Haut schnell empfindlich?', opts: ['Ja', 'Nein'] }
]
export const TYPE = ['Trockene Haut', 'Ölige Haut', 'Mischhaut', 'Normale Haut']
export const CLEAN = [['Gentle Cleansing Milk', 'Hydrating Toner'], ['Micellar Cleansing Water', 'Purifying Toner'], ['Micellar Cleansing Water', 'Purifying Toner'], ['Gentle Cleansing Milk', 'Hydrating Toner']]
export const CREAM = ['Ceramide Hydrating Night Cream', 'Light Moisturising Day Cream', 'Light Moisturising Day Cream', 'Light Moisturising Day Cream']
export const TIPS_AQ = ['Phase C mit viel Feuchtigkeit betonen, Peeling nur kurz einwirken lassen.', 'Phase B in der T-Zone mit kleinem Aufsatz gründlich arbeiten, Saugkraft normal.', 'Phase B gezielt in der T-Zone, Wangen sanfter behandeln.', 'Klassischer Ablauf mit allen drei Phasen.']
export const TIPS_MN = ['Mit 0,25 mm starten, danach viel Feuchtigkeit einarbeiten.', 'Vorher gründlich reinigen, bei aktiven Entzündungen nicht needeln.', 'Unterschiedliche Bereiche getrennt behandeln, T-Zone vorher gut klären.', 'Ablauf nach Lehrbuch, Tiefe je nach Zone bis 0,5 mm.']

export const ZONES = [
  { name: 'Stirn', aq: 'Großer Aufsatz, ruhige Züge von der Mitte nach außen. Gehört zur T-Zone, also in Phase B gründlich klären.', mn: 'Haut mit zwei Fingern leicht spannen, Bahnen horizontal, vertikal und diagonal.', d: '0,25–0,5 mm', care: 'Mimikfalten nicht überarbeiten, lieber mehrere Durchgänge mit wenig Druck.' },
  { name: 'Augenpartie', aq: 'Nur am Knochen arbeiten, nie auf dem Lid. Kleinster Aufsatz und niedrige Saugkraft.', mn: 'Nur am Orbitalknochen, nie auf dem Lid. Sehr kurze, sanfte Bewegungen.', d: '0,25 mm', care: 'Die Haut ist hier am dünnsten. Bei Unsicherheit lieber aussparen.' },
  { name: 'Nase', aq: 'Kleiner Aufsatz, kurze Züge vom Nasenrücken zur Seite. Ideal gegen verstopfte Poren in Phase B.', mn: 'Kleine Bewegungen, Nasenflügel mit leichtem Gegenzug spannen.', d: '0,25 mm', care: 'Rötungen sind hier schnell sichtbar, also zügig weiterarbeiten.' },
  { name: 'Wangen', aq: 'Großer Aufsatz, Züge von innen nach außen Richtung Ohr. Rhythmus: 1, 2, 3 und ziehen.', mn: 'Größte Fläche, gleichmäßige Bahnen in drei Richtungen.', d: 'bis 0,5 mm', care: 'Bei Rötungen oder Rosacea die Intensität reduzieren.' },
  { name: 'Kinn & Mund', aq: 'Teil der T-Zone: kurze Züge, Lippen aussparen.', mn: 'Hier startest du laut Behandlungsablauf mit 0,25 mm. Lippenrot aussparen.', d: '0,25–0,5 mm', care: 'Rund um den Mund mit leichtem Gegenzug arbeiten.' },
  { name: 'Hals & Dekolleté', aq: 'Von unten nach oben, niedrige Saugkraft. Phase C mit Hyaluron lohnt sich hier besonders.', mn: 'Dünne Haut, nur geringe Tiefe und wenig Druck.', d: '0,25 mm', care: 'Immer mit SPF abschließen, der Hals bekommt viel Sonne ab.' }
]
export const SHAPES = [[50, 31, 19, 6, 0], [34.7, 47.8, 8.3, 2.6, 1], [65.3, 47.8, 8.3, 2.6, 1], [50, 56.7, 4.4, 7, 2], [30.5, 63, 7.8, 7, 3], [69.5, 63, 7.8, 7, 3], [50, 76.7, 11, 5.8, 4], [50, 91, 9.4, 4.9, 5]]
export const TAGPOS = [[50, 22], [22, 43], [59, 52], [19, 70], [66, 73], [66, 92]]

export const PACK = ['Ausweis und Buchungsbestätigung', 'Bequeme Kleidung und geschlossene Schuhe', 'Haargummi, Haare zusammengebunden', 'Notizbuch oder diese App', 'Getränk und kleiner Snack']
export const PRAXIS_PLAN = [['10:00', 'Begrüßung, Hygiene und Vorbereitung des Arbeitsplatzes'], ['10:30', 'Live-Demo der kompletten Behandlung'], ['12:00', 'Mittagspause'], ['12:45', 'Du behandelst selbst am Modell, mit Feedback'], ['14:30', 'Fragen, Abschlussgespräch und Zertifikat']]
export const DISCOUNT_CODE = 'ABSOLVENTIN10'

export const COMBO = { name: 'Online Academy Kombi Aquafacial & Microneedling', price: '799 €', shop: 'https://lamidibeauty.de/products/online-academy-schulung-kombi-aquafacial-microneedling' }

// Verlängerung: 30 Tage 29 €, 6 Monate 99 €, 12 Monate 149 € (Shopify-Varianten, siehe shopify_renewals).
export const RENEW = { shop: 'https://lamidibeauty.de/products/academy-zugang-verlaengern', price: 'ab 29 €' }
