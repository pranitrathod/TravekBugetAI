import {Component, ChangeDetectorRef, inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {cities, listings, City, Listing} from './world-data';
import {estimateTrip, formatRange} from './world-budget';
import template from './world.html';

@Component({selector:'world-planner', standalone:true, imports:[FormsModule], template})
export class WorldPlanner {
  query = '';
  guests = 2;
  nights = 3;
  status = '';
  busy = false;
  mapBusy = false;
  mapMessage = '';
  matches: City[] = [];
  selected?: City;
  budget?: ReturnType<typeof estimateTrip>;
  places: Listing[] = [];
  readonly money = formatRange;
  readonly categories = ['Stays', 'Places to visit', 'Car rentals'];
  itinerary: Listing[][] = [];
  tripGuests = 0;
  tripNights = 0;
  printTrip() { window.print(); }

  private arrangeDays(places: Listing[]) {
    const sights = places.filter(place => place.category === 'Places to visit');
    const priority = (place: Listing) => place.fee === 'no' ? 0 :
      ['park', 'garden', 'viewpoint'].includes(place.kind || '') ? 1 : 2;
    sights.sort((first, second) => priority(first) - priority(second));
    const chosen = sights.slice(0, this.tripNights * 2);
    this.itinerary = Array.from({length: Math.ceil(chosen.length / 2)},
      (_, index) => chosen.slice(index * 2, index * 2 + 2));
  }

  private view = inject(ChangeDetectorRef);
  private request = 0;

  async search() {
    if (this.busy || !this.query.trim()) return;
    this.request++;
    this.selected = undefined;
    this.budget = undefined;
    this.matches = [];
    this.mapBusy = false;
    if (!this.validTrip()) return;
    this.busy = true;
    this.status = '';
    try {
      const query = this.query.trim();
      const results = await cities(query);
      const exact = results.filter(city => city.name.toLowerCase() === query.toLowerCase());
      if (results.length === 1 || exact.length === 1) {
        void this.explore(exact[0] || results[0]);
      } else {
        this.matches = results;
        this.status = results.length ? 'Choose the city you mean.' : 'No city found. Try a nearby city or check the spelling.';
      }
    } catch {
      this.status = 'City search is temporarily unavailable. Please try again.';
    } finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }

  async explore(city: City) {
    if (!this.validTrip()) return;
    const request = ++this.request;
    this.itinerary = [];
    this.tripGuests = this.guests;
    this.tripNights = this.nights;
    this.selected = city;
    this.budget = estimateTrip(city, this.guests, this.nights);
    this.matches = [];
    this.status = '';
    this.places = [];
    this.mapMessage = '';
    this.mapBusy = true;
    try {
      const places = await listings(city, 'museum attraction viewpoint gallery historic architecture nature');
      if (request === this.request) {
        this.places = places;
        this.arrangeDays(places);
      }
    } catch {
      if (request === this.request) this.mapMessage = 'The live directory is temporarily unavailable. You can still open map results below.';
    } finally {
      if (request === this.request) {
        this.mapBusy = false;
        this.view.markForCheck();
      }
    }
  }

  private validTrip() {
    if (Number.isInteger(this.guests) && this.guests >= 1 && this.guests <= 30 &&
        Number.isInteger(this.nights) && this.nights >= 1 && this.nights <= 90) return true;
    this.status = 'Enter 1–30 travellers and 1–90 nights.';
    return false;
  }

  items(category: string) {
    return this.places.filter(place => place.category === category).slice(0, 5);
  }

  maps(category: string) {
    const city = this.selected!;
    const term = category === 'Stays' ? 'hotels' : category === 'Places to visit' ? 'tourist attractions' : 'car rental';
    return 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(term + ' near ' + [city.name, city.admin1, city.country].filter(Boolean).join(', '));
  }
}
