import type {City} from './world-data';

export interface CostRange { low: number; high: number }
export interface BudgetLine { label: string; detail: string; amount: CostRange }
const range = (low: number, high: number): CostRange => ({
  low: Math.round(low), high: Math.round(high),
});
const multiply = (rate: CostRange, units: number) => range(rate.low * units, rate.high * units);

function distanceFromMumbai(city: City) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat = radians(city.latitude - 19.076);
  const lon = radians(city.longitude - 72.878);
  const h = Math.sin(lat / 2) ** 2 +
    Math.cos(radians(19.076)) * Math.cos(radians(city.latitude)) * Math.sin(lon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function estimateTrip(city: City, guests: number, nights: number) {
  const domestic = city.country_code === 'IN';
  const higherCost = ['US', 'CA', 'GB', 'CH', 'AU', 'NZ', 'SG', 'JP'].includes(city.country_code);
  const distance = distanceFromMumbai(city);
  const days = nights + 1;
  const rooms = Math.ceil(guests / 2);
  const lodging = domestic ? range(1800, 4200) : higherCost ? range(8500, 19000) : range(4500, 12500);
  const meals = domestic ? range(450, 1100) : higherCost ? range(2200, 5000) : range(1000, 3200);
  const local = domestic ? range(150, 450) : range(350, 1200);
  const activities = domestic ? range(200, 700) : range(600, 2200);
  // Relative daily spending from Budget Your Trip's India city comparison.
  const dailyUSD: Record<string,number> = {mumbai:77,amritsar:59,'bodh gaya':55,hyderabad:55,bikaner:53,pune:52,lucknow:51,delhi:49,'new delhi':49,haridwar:34,munnar:32,pushkar:31,varanasi:31,chennai:30,srinagar:26,jaipur:20};
  const cityAverage = domestic ? dailyUSD[city.name.toLowerCase()] : undefined;
  const scale = cityAverage ? cityAverage / 41 : 1;
  const lines: BudgetLine[] = [
    {label:'Hotels', detail:`${rooms} room(s) × ${nights} nights`, amount:multiply(lodging, rooms * nights)},
    {label:'Food', detail:`${guests} travellers × ${days} days`, amount:multiply(meals, guests * days)},
    {label:'Local transport', detail:'Public transport allowance', amount:multiply(local, guests * days)},
    {label:'Attractions', detail:'Admission allowance', amount:multiply(activities, guests * days)},
  ];
  for (const line of lines) line.amount = multiply(line.amount, scale);
  if (distance > 40) {
    const surface = domestic && distance < 350;
    const fare = surface ? range(400 + distance * 1.5, 1500 + distance * 4)
      : domestic ? range(4500 + distance * 2, 8500 + distance * 4)
      : range(16000 + distance * 4, 27000 + distance * 8);
    lines.push({label:surface ? 'Return train / bus' : 'Return flights',
      detail:'From Mumbai · per-traveller allowance included', amount:multiply(fare, guests)});
  }
  const sum = lines.reduce((total, line) => range(total.low + line.amount.low, total.high + line.amount.high), range(0, 0));
  return {
    cityBenchmark: Boolean(cityAverage), lines, total:sum, perPerson:range(sum.low / guests, sum.high / guests),
    rail: domestic && distance >= 350 ? multiply(range(600 + distance * 1.25, 1400 + distance * 3.2), guests) : undefined,
    car: multiply(domestic ? range(1500, 3500) : range(3800, 8500), days * Math.ceil(guests / 4)),
  };
}

const inr = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:0});
export function formatRange(amount: CostRange) {
  return `${inr.format(amount.low)} – ${inr.format(amount.high)}`;
}
