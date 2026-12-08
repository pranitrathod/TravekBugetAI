import {Component, ChangeDetectorRef, inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {cities, listings, relevance, City, Listing} from './world-data';
import template from './world.html';

const americanCities = [
  {name:'New York',interests:'art museums architecture shopping theatre broadway nightlife'},
  {name:'San Francisco',interests:'coast ocean bridges technology hills parks'},
  {name:'Chicago',interests:'architecture jazz museums lake food'},
  {name:'Orlando',interests:'family theme parks rides children'},
  {name:'Denver',interests:'mountains hiking trails nature outdoors'}
];
@Component({selector:'world-planner',standalone:true,imports:[FormsModule],template})
export class WorldPlanner {
  query=''; interests=''; status=''; busy=false; mapBusy=false; mapMessage='';
  matches:City[]=[]; selected?:City; places:Listing[]=[]; categories=['Stays','Car rentals','Places to visit'];
  nights=3; guests=2; room=2500; meal=700; car=2000; flight=0;
  private view=inject(ChangeDetectorRef);
  async search() {
    if(this.busy || this.mapBusy || !this.query.trim()) return;
    this.busy=true; this.status=''; this.matches=[]; this.selected=undefined;
    try {
      if (/^(usa|us|u\.s\.a\.?|united states( of america)?)$/i.test(this.query.trim())) {
        const scores=relevance(this.interests,americanCities.map(city=>city.interests));
        const ranked=americanCities.map((city,i)=>({...city,score:scores[i]})).sort((a,b)=>b.score-a.score);
        const results=await Promise.allSettled(ranked.map(city=>cities(city.name,'US')));
        this.matches=results.flatMap(result=>result.status==='fulfilled'?result.value.slice(0,1):[]);
        this.status=this.matches.length?'Five US city profiles compared against your interests. Choose a city to explore.':'City search unavailable. Please retry.';
      } else {
        this.matches=await cities(this.query.trim());
        this.status=this.matches.length?'Choose the matching location.':'No matching location. Try a nearby city or a different spelling.';
      }
    } catch { this.status='City search is temporarily unavailable. Please retry.'; }
    finally {this.busy=false;this.view.markForCheck();}
  }
  async explore(city:City) {
    if(this.mapBusy) return;
    this.selected=city; this.places=[]; this.mapMessage=''; this.mapBusy=true;
    const us=city.country_code==='US', india=city.country_code==='IN';
    this.room=us?14000:india?2500:7000;this.meal=us?4000:india?700:2200;this.car=us?6500:india?2000:4500;
    try {this.places=await listings(city,this.interests);}
    catch {this.mapMessage='The live map directory is unavailable. Use the map searches below or retry.';}
    finally {this.mapBusy=false;this.view.markForCheck();}
  }
  items(category:string){return this.places.filter(p=>p.category===category).slice(0,5);}
  maps(category:string){
    const city=this.selected!;
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(category+' near '+city.name+', '+(city.admin1||'')+', '+city.country);
  }
  total() {
    if (![this.nights,this.guests,this.room,this.car,this.meal,this.flight].every(n=>Number.isSafeInteger(n)&&n>=0) || this.nights<1 || this.guests<1) return 'Check your quantities';
    const days=this.nights+1;
    const amount=Math.ceil(this.guests/2)*this.room*this.nights+days*(this.guests*this.meal+this.car)+this.flight*this.guests;
    return '₹'+amount.toLocaleString('en-IN');
  }
}
