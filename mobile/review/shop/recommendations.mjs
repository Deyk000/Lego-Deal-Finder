export function suggestSets(active, saved, interests, now=Date.now()) {
  const savedIds = new Set(saved.map(set=>set.id));
  const candidates = active.filter(set=>set.offers.length && set.price!==null && !savedIds.has(set.id));
  const themes = new Map();
  for (const {theme} of interests) themes.set(theme,(themes.get(theme)||0)+1);
  for (const {theme} of saved) themes.set(theme,(themes.get(theme)||0)+3);
  const preferred = [...candidates].sort((a,b)=>(themes.get(b.theme)||0)-(themes.get(a.theme)||0));
  const deals = candidates.filter(set=>set.savings>0).sort((a,b)=>b.discount-a.discount);
  const cutoff = new Date(now-60*86400000).toISOString().slice(0,10);
  const today=new Date(now).toISOString().slice(0,10);
  const recent = candidates.filter(set=>set.releaseDate>=cutoff&&set.releaseDate<=today)
    .sort((a,b)=>b.releaseDate.localeCompare(a.releaseDate));
  const seeds = themes.size
    ? [...preferred.filter(set=>themes.has(set.theme)).slice(0,2),deals[0],recent[0]]
    : [deals[0],recent[0]];
  const selected=new Map(seeds.filter(Boolean).map(set=>[set.id,set]));
  const usedThemes=new Set([...selected.values()].map(set=>set.theme));
  for (const set of candidates) {
    if(selected.size>=4)break;
    if(usedThemes.has(set.theme))continue;
    selected.set(set.id,set);
    usedThemes.add(set.theme);
  }
  for(const set of preferred){if(selected.size>=4)break;selected.set(set.id,set);}
  return [...selected.values()];
}
