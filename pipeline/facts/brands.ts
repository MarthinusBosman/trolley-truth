/**
 * Brands: one spelling per brand, and which ones belong to a shop. A house brand is only ever the same product inside
 * its own shop, because "Pick n Pay Full Cream Milk" and "Checkers Housebrand Full Cream Milk" are different milks.
 */
import { foldAll, plain } from "../../shared/words.ts";

/** Letters and digits only: "Lil-Lets", "Lillets" and "LIL LETS" are one brand. */
export const brandKey = (s: string): string => plain(s).replace(/\band\b/g, "").replace(/[^a-z0-9]/g, "");

/** Owner -> its brands. The first word of each group is the shop group. */
const HOUSE: Record<string, string[]> = {
  pnp: ["Pick n Pay", "PnP", "Pick 'n Pay", "PnP No Name", "No Name", "NoName", "No Name Brand", "PnP Livewell", "LiveWell", "PnP Crafted Collection", "Crafted Collection", "PnP Select", "PnP Finest", "PnP Organic", "PnP Green", "PnP Smart Price", "PnP Country Grown", "PnP Free Range", "PnP Mama's Choice", "PnP Baby", "PnP Pantry", "PnP Kids", "PnP Bakery", "PnP Deli", "Pick n Pay Select", "PnP Value", "Boxer"],
  shoprite: ["Checkers Housebrand", "Checkers House Brand", "Housebrand", "Checkers", "Shoprite", "Ritebrand", "Shoprite Ritebrand", "Simple Truth", "Forage and Feast", "Forage & Feast", "Freshmark", "Padkos", "Oh My Goodness", "Oh My Goodness!", "The Bakery", "Farmer's Choice Checkers", "Championship Boerewors", "Certified Natural Lamb", "Steakhouse Classic", "Medirite", "Medirite Pharmacy", "Medirite Plus", "Jolly Tots", "Petshop", "Petshop Science", "Essentials", "Lovies", "Crystal Valley", "Hyper Value", "Pot O' Gold", "Pot O Gold", "Kitchen Essentials", "The Kitchen", "Baby Things Checkers", "Homegrown", "CarbSmart Checkers", "Super Brite", "Pretty Woman", "Pretty Girl", "Magic Moments", "Zip Home", "Gourmade"],
  woolworths: ["Woolworths", "Woolworths Food", "WCellar", "WBeauty", "Woolies", "WBaby", "W Beauty"],
  clicks: ["Clicks", "Clicks Expert", "Clicks Hygiene", "Clicks Femme", "Clicks Baby", "Clicks Skincare Collection", "Clicks Skincare", "Made 4 Baby", "Made 4 Tots", "Smartbite", "Payless", "Oh So Heavenly", "D'licious", "Clicks Pro", "Clicks Sugarlean"],
  dischem: ["Dis-Chem", "Dischem", "Lifestyle Food", "Dis-Chem Lifestyle", "Medic", "Basics", "Home Butler", "Bathmate", "Dentalmate", "Softi", "Nature's Nourishment", "Natures Nourishment", "Baby Things", "Natures Edition", "Nature's Edition", "Stepping Out"],
  makro: ["Aro", "M", "Savemor", "Makro"],
  wellness: ["Wellness", "Wellness Warehouse"],
};
/** Not brands at all: counters inside the shop and placeholders. */
const NOT_BRANDS = new Set(["Butchery", "Bakery", "The Bakery", "Deli", "In-Store Deli", "In Store Deli", "Unbranded", "Archived", "Limited Edition", "Dispensary", "Natural Products", "Generic", "None", "N/A", "Other", "Assorted", "No Brand", "Brand", "Various", "Fresh Produce", "Floral", "Produce", "Loose", "Kitchen", "The Deli", "Fishmonger", "Frozen", "Candle", "Surgical", "Pop", "Bonnet", "Led", "Pet", "Sponge", "Incontinence", "Shaving Foam", "Dressings", "First Aid", "Turkish", "Double Crunch"].map(brandKey));

/** Other spellings of one brand; ranges that shops list as a brand of their own fold into the maker's brand. */
const ALIAS: Record<string, string> = Object.fromEntries(Object.entries({
  "Cadbury": ["Cadburys", "Cadbury Dairy Milk", "Cadbury's"], "Johnson's": ["Johnsons Baby", "Johnson's Baby", "Johnson & Johnson", "Johnson and Johnson", "Johnsons"],
  "Nivea": ["Nivea Men", "Nivea Baby", "Nivea Sun", "Nivea For Men", "Nivea Visage"], "Dove": ["Dove Men+Care", "Dove Men Care", "Dove Men", "Dove Baby"], "Dove Cotton": ["Dove Sunpac"],
  "Coca-Cola": ["Coke", "Coca Cola", "Coca-Cola Zero"], "Iwisa": ["Iwisa No 1", "Iwisa No. 1", "Iwisa No.1"], "Kellogg's": ["Kelloggs", "Kellogg"], "Lay's": ["Lays"],
  "Mrs Ball's": ["Mrs Balls", "Mrs H.S. Ball's", "Mrs H S Balls", "Mrs. H.S. Balls", "Mrs HS Balls", "Mrs H.S. Ball’s Chutney"], "Sofn'free": ["Sofn Free", "Sofnfree"], "Sta-Soft": ["Sta Soft", "StaSoft"],
  "L'Oréal": ["Loreal Paris", "L'Oreal", "Loreal", "L'Oreal Paris", "Elvive", "Loreal Elvive"], "Steri Stumpie": ["Steri Stumpi"], "Liqui Fruit": ["Liquifruit", "Liqui-Fruit"],
  "Nestlé": ["Nestle"], "Nescafé": ["Nescafe", "Nescafe Gold", "Nescafe Ricoffy", "Nescafe Classic", "Nescafe Dolce Gusto", "Nescafe Cappuccino", "Nescafe Espresso Concentrate"], "Ricoffy": [], "Rexona": ["Shield", "Rexona Shield", "Rexona Men", "Rexona Women", "Shield Men", "Shield Women", "Rexona Shield Men"],
  "Baby Soft": ["Babysoft"], "Pot O' Gold": ["Pot O Gold"], "Bakers": ["Bakers Biscuits"], "Rhodes": ["Rhodes Quality", "Rhodes Squish"], "Squish": [], "Lancewood": ["Lancewoods"], "Fair Cape": ["Fair Cape Dairies", "Faircape", "Fair Cape Free Range"],
  "Dr. Oetker": ["Dr Oetker", "Dr.oetker"], "Weet-Bix": ["Bokomo Weet-Bix", "Weetbix"], "Bokomo": [], "Ina Paarman": ["Ina Paarmans", "Ina Paarman's Kitchen", "Ina Paarman's"], "All Gold": ["Tiger Brands All Gold"], "Koo": ["KOO"],
  "African Extracts": ["African Extracts Rooibos"], "Husky": ["Purina Husky"], "Bobtail": [], "Royal Canin": [], "Pedigree": [], "Whiskas": [], "Eet-Sum-Mor": [], "Buttanut": ["Buttanutt"], "Lil-Lets": ["Lillets", "Lil Lets"],
  "Vaseline": ["Vaseline Men", "Vaseline Intensive Care"], "Clover": ["Clover Dairy", "Clover Danone"], "Parmalat": ["Parmalat Everfresh"], "Colgate": ["Colgate Plax", "Colgate-Palmolive"], "Oral-B": ["Oral B", "OralB"], "Head & Shoulders": ["Head and Shoulders"],
  "Epi-max": ["Epimax", "Epi Max", "Epi-Max Baby"], "Dis-Chem": ["Dischem"], "Good Stuff": ["Goodstuff"], "Safari": ["Safari Dried Fruit"], "Hinds": ["Hinds Spices", "Hinds Southern Coating"], "Fisherman's Friend": ["Fisherman Friend", "Fishermans"],
  "Sally Williams": ["Sally Williams Fine Foods"], "Ferrero": ["Ferrero Rocher"], "Nando's": ["Nandos"], "Hill's": ["Hills", "Hill's Science Plan", "Hills Science Plan"], "Futurelife": ["Future Life"], "Ceres": ["Ceres Fruit Juices"], "Pick n Pay": ["PnP", "Pick 'n Pay"],
  "Checkers Housebrand": ["Checkers House Brand", "Housebrand"], "Ritebrand": ["Shoprite Ritebrand"], "No Name": ["PnP No Name", "NoName", "No Name Brand"], "Sunlight": ["Sunlight 2in1"], "Gummy Zone": [], "Danone": ["Danone Nutriday"], "Nutriday": [],
  "Aunt Jackie's": ["Aunt Jackies", "Aunty Jackies"], "Eno": ["ENO"], "Skin Republic": ["Skinrepublic"], "Tresemmé": ["Tresemme"], "A.Vogel": ["A. Vogel", "A Vogel", "Avogel"], "Strepsils": ["Strepsil"], "Tetley": [], "Olé": [],
}).flatMap(([to, from]) => from.map((f) => [brandKey(f), to])));
/** Lines in a title that show the maker when the shop gives none; also used to find brands in Pick n Pay titles. */
export const MORE_BRANDS = ["Clover", "Tastic", "Spekko", "Selati", "Huletts", "White Star", "Ace", "Iwisa", "Impala", "Albany", "Sasko", "Blue Ribbon", "Sunbake", "Koo", "All Gold", "Lucky Star", "Glenryck", "Saldanha", "John West", "Bull Brand", "Rhodes", "Miami", "Knorr", "Knorrox", "Royco", "Imana", "Robertsons", "Rajah", "Hinds", "Aromat", "Maggi", "Kellogg's", "Bokomo", "Jungle", "Weet-Bix", "ProNutro", "Futurelife", "Ouma", "Bakers", "Simba", "Lay's", "Doritos", "Willards", "Pringles", "NikNaks", "Fritos", "Cadbury", "Nestlé", "Lindt", "Beacon", "Aero", "Kit Kat", "Bar One", "Tex", "Mentos", "Stimorol", "Orbit", "Coca-Cola", "Pepsi", "Sprite", "Fanta", "Stoney", "Sparletta", "Schweppes", "Appletiser", "Grapetiser", "Liqui Fruit", "Ceres", "Clifton", "Oros", "Brookes", "Tropika", "Cappy", "Powerade", "Energade", "Red Bull", "Monster", "Bonaqua", "Aquelle", "Valpre", "Nescafé", "Ricoffy", "Frisco", "Jacobs", "Douwe Egberts", "Five Roses", "Joko", "Glen", "Freshpak", "Laager", "Milo", "Horlicks", "Nesquik", "Cremora", "Ellis Brown", "Parmalat", "Lancewood", "Fair Cape", "Danone", "Nutriday", "Yogi Sip", "Inkomazi", "First Choice", "Bonnita", "Simonsberg", "Melrose", "Rama", "Stork", "Flora", "Blossom", "Holsum", "Nulaid", "Eskort", "Enterprise", "Renown", "Farmer Brown", "Rainbow", "Goldi", "County Fair", "Sea Harvest", "I&J", "McCain", "Fry's", "Omo", "Sunlight", "Skip", "Maq", "Surf", "Ariel", "Sta-Soft", "Comfort", "Handy Andy", "Domestos", "Jik", "Mr Min", "Windolene", "Vim", "Harpic", "Duck", "Glade", "Airwick", "Doom", "Raid", "Baygon", "Twinsaver", "Baby Soft", "Carlton", "Kleenex", "Pampers", "Huggies", "Cuddlers", "Purity", "Nestum", "Cerelac", "Nan", "Lactogen", "S-26", "Similac", "Colgate", "Aquafresh", "Sensodyne", "Listerine", "Oral-B", "Dove", "Lux", "Protex", "Lifebuoy", "Dettol", "Savlon", "Nivea", "Vaseline", "Ponds", "Rexona", "Axe", "Gillette", "Bic", "Always", "Kotex", "Lil-Lets", "Stayfree", "Pedigree", "Bobtail", "Whiskas", "Friskies", "Royal Canin", "Montego", "Epol", "Husky", "Eno", "Panado", "Grand-Pa", "Disprin", "Vicks", "Strepsils", "Med-Lemon", "Corenza", "Berocca", "Wellington's", "Mrs Ball's", "Crosse & Blackwell", "Hellmann's", "Nando's", "Steers", "Spur", "Jimmy's", "Ina Paarman", "Black Cat", "Yum Yum", "Nutella", "Bovril", "Marmite", "Fatti's & Moni's", "Fattis and Monis", "Barilla", "Snowflake", "Golden Cloud", "Moir's", "Royal", "Snappy Tom", "Eveready", "Duracell", "Energizer", "Tuffy", "Glad", "Lion", "Denny", "Darling", "Dewfresh", "Douglasdale", "Orley Whip", "Ultra Mel", "Danette", "Crystal Valley", "Ola", "Country Fresh", "Gatti's", "Magnum", "Dairymaid", "Wilson's", "Manhattan", "Maynards", "Safari", "Montagu", "Sally Williams", "Pakco", "Packo", "Osman's", "Cape Herb & Spice", "Nola", "B-well", "Olive Pride", "Willow Creek", "Excella", "Sunfoil", "D'Lite", "Cerebos", "Buttanut", "Mama's", "Today", "Sweet-O", "Super C", "Bisto", "Oxo", "Tiger", "Morvite", "Maltabella", "Kiwi", "Nugget", "Cobra", "Sunbeam", "Brasso", "Vanish", "Finish", "Shield", "Clere", "Dawn", "Ingram's", "Satiskin", "Johnson's", "Bennetts", "Elizabeth Anne's", "Sorbet", "Garnier", "Revlon", "Organics", "Sunsilk", "Tresemmé", "Pantene", "Head & Shoulders", "Dark and Lovely", "Sofn'free", "Mum", "Playboy", "Brut", "Old Spice", "Status", "Peaceful Sleep", "Tabard"];

const houseOf = new Map<string, string>();
for (const [owner, names] of Object.entries(HOUSE)) for (const n of names) houseOf.set(brandKey(n), owner);
/** Which shop group owns this brand, or null. */
export const houseOwner = (brand: string | null): string | null => (brand ? houseOf.get(brandKey(brand)) ?? null : null);
/** Shops that belong to one group sell the same house brands. */
export const GROUP: Record<string, string> = { checkers: "shoprite" };

/** Finds brands at the start of titles. Fill it with every brand name the shops give. */
export class BrandBook {
  #names = new Map<string, string>();
  #count = new Map<string, number>();
  #longest = 1;
  constructor(brands: Iterable<string | null | undefined> = []) {
    for (const b of [...MORE_BRANDS, ...Object.values(HOUSE).flat()]) this.add(b, 5);
    for (const b of brands) if (b) this.add(b);
  }
  add(raw: string, n = 1): void {
    const k = brandKey(raw);
    if (k.length < 2 || NOT_BRANDS.has(k)) return;
    this.#count.set(k, (this.#count.get(k) ?? 0) + n);
    if (!this.#names.has(k)) { this.#names.set(k, nice(ALIAS[k] ?? raw)); this.#longest = Math.max(this.#longest, raw.split(/\s+/).length + 1); }
  }
  /** One spelling for a brand as a shop wrote it; null for placeholders. */
  canon(raw: string | null | undefined): string | null {
    if (!raw) return null;
    const k = brandKey(raw);
    if (!k || NOT_BRANDS.has(k)) return null;
    return ALIAS[k] ?? this.#names.get(k) ?? nice(raw);
  }
  /** Every brand a title mentions, wherever it stands: "Nestle Smarties Mini" is on the shelf of Nestlé and on that of Smarties. */
  mentions(title: string): string[] {
    const w = title.replace(/[™®©]/g, "").split(/[\s/,]+/), out = new Set<string>();
    for (let i = 0; i < w.length; i++) for (let n = Math.min(4, w.length - i); n > 0; n--) {
      const k = brandKey(w.slice(i, i + n).join(" "));
      if (k.length >= 3 && (this.#count.get(k) ?? 0) >= 2 && !COMMON.has(k)) { out.add(brandKey(ALIAS[k] ?? this.#names.get(k)!)); break; }
    }
    return [...out];
  }
  /** The longest known brand the title starts with (needs two sightings, or the built-in list). */
  start(title: string): string | null {
    const w = title.replace(/[™®©]/g, "").split(/\s+/);
    for (let n = Math.min(this.#longest, w.length); n > 0; n--) {
      const k = brandKey(w.slice(0, n).join(" "));
      if (k.length >= 2 && (this.#count.get(k) ?? 0) >= 2 && !COMMON.has(k)) return ALIAS[k] ?? this.#names.get(k)!;
    }
    return null;
  }
}
/** Real brands that are also ordinary first words of titles. */
const COMMON = new Set(["pure", "fresh", "classic", "original", "natural", "organic", "premium", "royal", "today", "glen", "super", "golden", "country", "farm", "garden", "whole", "baby", "kids", "mini", "large", "sweet", "simply", "delicious", "traditional", "essential", "active", "home", "kitchen", "vital", "lion", "tiger", "m", "aro", "chocolate", "coffee", "tea", "milk", "bread", "chicken", "beef", "long", "all", "white", "black", "green", "red", "free", "health", "beauty", "care", "comfort", "duck", "status", "score", "game", "ace", "tex", "rose", "honey", "ginger", "rooibos", "cheese", "sugar", "dog", "cat", "pet", "braai", "the", "biltong", "vitamin", "vitaminc", "magnesium", "olive", "coconut", "crunchy", "smooth", "creamy", "light", "lite", "wild", "farmhouse", "mixed", "assorted", "yum", "good", "best", "real", "true"]);

function nice(raw: string): string {
  const s = raw.replace(/[™®©]/g, "").replace(/\s+/g, " ").trim();
  // SHOUTING becomes Title Case, except short ones like BIC, KOO and ORS.
  return s.length > 4 && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s&-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : s;
}

/**
 * Makers whose products Woolworths lists under its own name. For all others its own word stands: "Canola Oil", "Rainbow Slaw" and
 * "Sage 15 g" are its own products, although other shops sell brands called Canola, Rainbow and Sage.
 */
const GUESTS = new Set(["Lurpak", "Red Bull", "Lindt", "Peppadew"].map(brandKey));

/** Does a title name this brand, however it is spaced, or one telling word of it ("I Love Black Pepper" of I Love Spice)? */
export const namesBrand = (title: string, brand: string): boolean => { if (brandKey(title).includes(brandKey(brand))) return true; const said = new Set(foldAll(title)); return foldAll(brand).some((w) => w.length > 3 && said.has(w)); };
/**
 * Checkers and Shoprite write the brand in nearly every title, but fill in the wrong one now and then: Bayer's aspirin stands under Savlon, Benylin under
 * CeraVe, Calpol under Progauze. When the title starts with another brand that we know, the title is right. Not for these: a counter, and makers whose
 * name the title leaves out ("Quality Street" of Nestlé, "Pretzels" of Truda).
 */
const LEFT_OUT = new Set(["Freshmark", "In-Store Bakery", "Truda", "Cape Foods", "Nestlé", "Bakers", "Super M", "USN"].map(brandKey)), WRITES_IT = new Set(["checkers", "shoprite"]);

export interface BrandRead { brand: string | null; /** shop group that owns it */ house: string | null }
/** The brand of one shop item: the shop's own field first, then the start of the title. */
export function readBrand(book: BrandBook, store: string, name: string, raw: string | null | undefined): BrandRead {
  const start = book.start(name);
  let brand = book.canon(raw);
  if (store === "woolworths") brand = brand && brandKey(brand) !== "woolworths" ? brand : start && !houseOwner(start) && (!brand || GUESTS.has(brandKey(start))) ? start : "Woolworths";
  else if (!brand) brand = start;
  else if (WRITES_IT.has(store) && start && !namesBrand(name, brand) && !namesBrand(name, raw!) && !LEFT_OUT.has(brandKey(brand))) brand = start;
  return { brand, house: houseOwner(brand) };
}
