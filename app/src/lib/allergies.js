// Allergies: the list to choose from, and which drugs an allergy matches.
// Why it works this way: DECISIONS.md, entry 3. The groups and the matching are
// the same as allergy_groups() and allergy_hits() in migration 0019: change both
// together, because the server repeats the check when a sale is completed.
const GROUPS = [
  { name: 'Penicillins', pattern: /cillin/i, examples: 'amoxicillin, flucloxacillin' },
  { name: 'NSAIDs and aspirin', pattern: /nsaid|aspirin|acetylsalicylic|ibuprofen|diclofenac|naproxen|ketoprofen|meloxicam|celecoxib|mefenamic/i, examples: 'ibuprofen, diclofenac, naproxen' },
  { name: 'Sulfonamide antibiotics', pattern: /sul(f|ph)onamide|sul(f|ph)a(?!t)|co-trimoxazole/i, examples: 'co-trimoxazole' },
  { name: 'Cephalosporins', pattern: /cephalosporin|cef/i, examples: 'cefuroxime, cefixime' },
  { name: 'Macrolides', pattern: /macrolide|thromycin/i, examples: 'azithromycin, clarithromycin' },
  { name: 'Quinolones', pattern: /quinolone|floxacin/i, examples: 'ciprofloxacin, levofloxacin' },
  { name: 'Tetracyclines', pattern: /cycline/i, examples: 'doxycycline' },
  { name: 'ACE inhibitors', pattern: /ace inhibitor|[aoi]pril/i, examples: 'lisinopril, enalapril' },
];
const groupsIn = (text) => GROUPS.filter((x) => x.pattern.test(text)).map((x) => x.name);
const ingredients = (text) => text.trim().toLowerCase().split(/\s*[/+]\s*/);

export function allergyHits(allergy, drug) {
  const name = allergy.trim();
  if (!name) return false;
  const parts = ingredients(drug.generic || '');
  const groups = groupsIn(`${drug.generic || ''} ${drug.klass || ''}`);
  return ingredients(name).some((x) => parts.includes(x))
    || groupsIn(name).some((x) => groups.includes(x))
    || (drug.klass || '').toLowerCase().includes(name.toLowerCase().replace(/s$/, ''));
}

// Penicillins and cephalosporins can cause the same reaction (DECISIONS.md, entry 4).
// The same rule is in allergy_crosses(), migration 0020.
// FLAGGED FOR REVIEW: no Jordanian guideline was found, so this rule may change.
const CROSS = [['Penicillins', 'Cephalosporins'], ['Cephalosporins', 'Penicillins']];
export function allergyCrosses(allergy, drug) {
  const mine = groupsIn(allergy);
  const groups = groupsIn(`${drug.generic || ''} ${drug.klass || ''}`);
  return CROSS.some(([a, b]) => mine.includes(a) && groups.includes(b));
}

// How bad the reaction was is kept with the name: "Penicillins (mild reaction)".
const REACTION = / \((mild|serious) reaction\)$/;
export const baseName = (allergy) => allergy.replace(REACTION, '');
export const reactionOf = (allergy) => allergy.match(REACTION)?.[1] || null; // 'mild' | 'serious' | null
export const withReaction = (allergy, reaction) => baseName(allergy) + (reaction ? ` (${reaction} reaction)` : '');

// Can the app check this allergy at all? "Latex", or an old spelling mistake, cannot be checked.
export const canCheck = (allergy, drugs) => groupsIn(allergy).length > 0 || drugs.some((d) => allergyHits(allergy, d));

// The list: the groups, then every ingredient in the pharmacy's own catalog.
export function allergyOptions(drugs) {
  const byName = new Map();
  for (const d of drugs) {
    if (!d.generic) continue;
    const o = byName.get(d.generic) || { name: d.generic, brands: [], group: groupsIn(`${d.generic} ${d.klass || ''}`)[0] };
    o.brands.push(d.brand);
    byName.set(d.generic, o);
  }
  return [
    ...GROUPS.map((x) => ({ name: x.name, isGroup: true, note: `e.g. ${x.examples}`, words: `${x.name} ${x.examples}` })),
    ...[...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
      .map((o) => ({ name: o.name, note: [...new Set(o.brands)].join(', ') + (o.group ? ` · also warns for ${o.group}` : ''), words: `${o.name} ${o.brands.join(' ')}` })),
  ];
}

// letters to add, drop or change to turn one word into the other
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

// The list entry that a misspelled name most likely means, or null.
export function closest(text, options) {
  const plain = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
  const mine = plain(text);
  if (mine.length < 4) return null;
  let best = null;
  for (const o of options) {
    for (const word of [o.name, ...o.words.split(/[^\p{L}]+/u)]) {
      if (plain(word).length < 4) continue;
      const d = distance(mine, plain(word));
      if (d <= Math.max(1, Math.floor(mine.length / 4)) && (!best || d < best.d)) best = { d, name: o.name };
    }
  }
  return best?.name || null;
}
