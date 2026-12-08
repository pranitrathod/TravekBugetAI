export interface City {
  id:number; name:string; country:string; country_code:string; admin1?:string;
  latitude:number; longitude:number;
}
export interface Listing { name:string; category:string; url:string; description:string; kind?:string; fee?:string }
async function readJson(url:string, milliseconds:number) {
  const response = await fetch(url,{signal:AbortSignal.timeout(milliseconds)});
  if (!response.ok) throw new Error('Provider unavailable');
  return response.json();
}
export async function cities(name:string, country=''):Promise<City[]> {
  const params = new URLSearchParams({name,count:'8',language:'en',format:'json'});
  if (country) params.set('countryCode',country);
  const data = await readJson('https://geocoding-api.open-meteo.com/v1/search?'+params,10000);
  return (data.results || []).filter((city:City)=>Number.isFinite(city.latitude) && Number.isFinite(city.longitude));
}
async function osmListings(city:City, interests:string):Promise<Listing[]> {
  const near = '(around:6000,' + Number(city.latitude) + ',' + Number(city.longitude) + ')';
  const filters = ['[leisure~"^(park|garden)$"]','[tourism~"^(hotel|hostel|guest_house)$"]','[amenity="car_rental"]','[tourism~"^(museum|attraction|viewpoint|gallery|zoo)$"]'];
  const query = '[out:json][timeout:15];'+filters.map(filter=>'nwr'+filter+'[name]'+near+';out tags 35;').join('');
  let data;
  try {
    data = await readJson('https://overpass-api.de/api/interpreter?'+new URLSearchParams({data:query}),15000);
    if (data.remark || !Array.isArray(data.elements)) throw new Error('Incomplete map response');
  } catch {
    // A small downtown map extract keeps the planner useful when Overpass is busy.
    const box = [city.longitude-0.005,city.latitude-0.005,city.longitude+0.005,city.latitude+0.005];
    data = await readJson('https://api.openstreetmap.org/api/0.6/map.json?bbox='+box.join(','),15000);
  }
  const unique = new Map<string,Listing>();
  for (const item of data.elements) {
    const tags = item.tags || {};
    const name = tags['name:en'] || tags.name;
    const tourism = ['hotel','hostel','guest_house','museum','attraction','viewpoint','gallery','zoo'];
    if (!name || !(tourism.includes(tags.tourism) || ['park','garden'].includes(tags.leisure) || tags.amenity==='car_rental')) continue;
    const category = tags.amenity==='car_rental'?'Car rentals':['hotel','hostel','guest_house'].includes(tags.tourism)?'Stays':'Places to visit';
    unique.set(category+name,{name,category,kind:tags.tourism || tags.leisure || tags.amenity,fee:tags.fee,url:'https://www.openstreetmap.org/'+item.type+'/'+item.id,description:[name,tags.tourism,tags.description,tags.historic,tags.artwork_type].filter(Boolean).join(' ')});
  }
  const places = [...unique.values()];
  const score = relevance(interests,places.map(p=>p.description));
  return places.map((p,i)=>({p,score:score[i]})).sort((a,b)=>b.score-a.score).map(item=>item.p);
}
// TF-IDF cosine similarity favours distinctive shared terms over common words.
export function relevance(query:string, documents:string[]):number[] {
  const words = (s:string)=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const corpus = documents.map(words);
  const vector = (tokens:string[])=>{
    const weights = new Map<string,number>();
    for(const term of tokens) {
      const count = corpus.filter(doc=>doc.includes(term)).length;
      weights.set(term,(weights.get(term)||0)+1+Math.log((1+corpus.length)/(1+count)));
    }
    return weights;
  };
  const target = vector(words(query));
  const magnitude = (v:Map<string,number>)=>Math.hypot(...v.values());
  return corpus.map(doc=>{
    const v = vector(doc);
    const dot = [...v].reduce((sum,[word,value])=>sum+value*(target.get(word)||0),0);
    return dot/(magnitude(v)*magnitude(target)||1);
  });
}

export async function listings(city: City, interests: string): Promise<Listing[]> {
  const groups = [['HOTEL','Stays'], ['RENTAL','Car rentals'], ['SIGHT','Places to visit']];
  const results = await Promise.allSettled(groups.map(async ([code,category]) => {
    const params = new URLSearchParams({category:code, lat:String(city.latitude), lon:String(city.longitude)});
    const rows = await readJson('/api/places?' + params, 12000);
    return rows.map((row: {name:string;address:string;kind:string;latitude:number;longitude:number}): Listing => ({
      name:row.name, category, kind:row.kind, description:row.address,
      url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(row.name+' '+row.address+' '+city.name)
    }));
  }));
  const places: Listing[] = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
  const missing = groups.filter(([,category]) => !places.some(place => place.category === category));
  if (missing.length) {
    try {
      const extra = await osmListings(city, interests);
      places.push(...extra.filter(place => missing.some(([,category]) => category === place.category)));
    } catch (error) {
      if (!places.length) throw error;
    }
  }
  return places;
}
