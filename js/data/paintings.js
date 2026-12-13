// Stable upgrade IDs and local framed images shared by the Depot, apartment and firm.
export const PAINTING_PRICE = 200;
export const POSITIONS = ['Left', 'Center', 'Right'];

export const PAINTINGS = [
  { slug: "mona-lisa", name: "Mona Lisa",
    artist: "Leonardo da Vinci", year: "c. 1503–1519",
    desc: "Soft shadows blur the edges of a Florentine woman’s smile. A winding road disappears into the mountains behind her." },
  { slug: "the-starry-night", name: "The Starry Night",
    artist: "Vincent van Gogh", year: "1889",
    desc: "Inspired by the view from Saint-Rémy, Van Gogh sets a quiet village under a sky of swirling blue and blazing stars." },
  { slug: "the-last-supper", name: "The Last Supper",
    artist: "Leonardo da Vinci", year: "c. 1495–1498",
    desc: "Jesus announces that one of the twelve apostles will betray him. Shock ripples down both sides of the table." },
  { slug: "the-scream", name: "The Scream",
    artist: "Edvard Munch", year: "1893",
    desc: "A figure clutches its face beneath a blood-red sky as the lines of the Oslo fjord seem to shudder." },
  { slug: "guernica", name: "Guernica",
    artist: "Pablo Picasso", year: "1937",
    desc: "Fractured figures in black, white and gray convey the terror of the bombing of a Basque town during the Spanish Civil War." },
  { slug: "girl-with-a-pearl-earring", name: "Girl with a Pearl Earring",
    artist: "Johannes Vermeer", year: "c. 1665",
    desc: "In this Dutch character study, a young woman in a blue-and-gold turban turns toward us. A pearl catches the light." },
  { slug: "the-birth-of-venus", name: "The Birth of Venus",
    artist: "Sandro Botticelli", year: "c. 1484–1486",
    desc: "Wind deities blow Venus ashore on a giant scallop shell. A figure on the beach holds out a flowered cloak." },
  { slug: "the-creation-of-adam", name: "The Creation of Adam",
    artist: "Michelangelo", year: "c. 1508–1512",
    desc: "On the Sistine Chapel ceiling, a narrow gap between two fingertips captures the moment God reaches out to give Adam life." },
  { slug: "the-night-watch", name: "The Night Watch",
    artist: "Rembrandt van Rijn", year: "1642",
    desc: "Shafts of light pick out faces and gestures as a militia company steps forward from the shadows." },
  { slug: "the-persistence-of-memory", name: "The Persistence of Memory",
    artist: "Salvador Dalí", year: "1931",
    desc: "Soft pocket watches droop over a bare branch and a ledge in a dreamlike coastal landscape." },
  { slug: "the-kiss", name: "The Kiss",
    artist: "Gustav Klimt", year: "1907–1908",
    desc: "Gold leaf wraps the couple in a single shimmering silhouette. Angular shapes on his robe meet the circles and flowers of hers." },
  { slug: "las-meninas", name: "Las Meninas",
    artist: "Diego Velázquez", year: "1656",
    desc: "The young Infanta Margaret Theresa stands among her attendants. Velázquez looks up from his easel, and a distant mirror reveals the king and queen." },
  { slug: "the-school-of-athens", name: "The School of Athens",
    artist: "Raphael", year: "1509–1511",
    desc: "Under soaring arches, Plato points skyward and Aristotle extends a hand toward the earth. Philosophers gather around them on the steps." },
  { slug: "american-gothic", name: "American Gothic",
    artist: "Grant Wood", year: "1930",
    desc: "A farmer and his daughter stand before a white Iowa house. The tines of his pitchfork echo the pointed Gothic window above them." },
  { slug: "water-lilies", name: "Water Lilies (Nymphéas)",
    artist: "Claude Monet", year: "c. 1899–1926",
    desc: "In this 1906 canvas from Monet’s Water Lilies series, pink and white flowers float among reflections of the sky and trees at Giverny." },
  { slug: "the-garden-of-earthly-delights", name: "The Garden of Earthly Delights",
    artist: "Hieronymus Bosch", year: "c. 1490–1510",
    desc: "Bosch opens his triptych with Eden, fills its center with giant fruit and fantastical creatures, and plunges the right panel into a fiery Hell." },
  { slug: "la-grande-jatte", name: "A Sunday Afternoon on the Island of La Grande Jatte",
    artist: "Georges Seurat", year: "1884–1886",
    desc: "A crowd of Parisians strolls and rests along the Seine. Up close, the sunlit grass and cool shadows resolve into tiny dots of color." },
  { slug: "the-great-wave-off-kanagawa", name: "The Great Wave off Kanagawa",
    artist: "Katsushika Hokusai", year: "c. 1831", medium: "Woodblock print",
    desc: "Claw-like fingers of foam curl above three boats. Far beyond them, snow-capped Mount Fuji fits inside the hollow of the wave." },
  { slug: "liberty-leading-the-people", name: "Liberty Leading the People",
    artist: "Eugène Delacroix", year: "1830",
    desc: "Liberty raises the French tricolor above a barricade as a crowd follows her through the smoke of the July Revolution." },
  { slug: "impression-sunrise", name: "Impression, Sunrise",
    artist: "Claude Monet", year: "1872",
    desc: "An orange sun rises above the mist in Le Havre harbor. Its reflection breaks into short strokes of paint in the work that gave Impressionism its name." },
].map(work => ({ ...work, id: 'painting_' + work.slug.replaceAll('-', '_'), cost: PAINTING_PRICE }));

const byId = new Map(PAINTINGS.map(work => [work.id, work]));
export function painting(id) { return byId.get(id); }

// Preserve intentional gaps. A guest receives only the three visible IDs.
export function paintingSlots(raw, owned) {
  const seen = new Set();
  return POSITIONS.map((_, index) => {
    const id = Array.isArray(raw) && raw[index];
    if (!painting(id) || seen.has(id) || (owned && !owned.includes(id))) return null;
    seen.add(id);
    return id;
  });
}

export function nextPaintingSlot(slots) {
  return [1, 0, 2].find(index => !slots[index]) ?? -1;
}

// Moving a displayed work swaps positions. A new work displaces the old one
// into storage, which is simply the owned works absent from the wall.
export function hangPainting(slots, id, index) {
  const next = [...slots];
  const from = id === null ? -1 : slots.indexOf(id);
  if (from !== -1) next[from] = slots[index];
  next[index] = id;
  return next;
}
