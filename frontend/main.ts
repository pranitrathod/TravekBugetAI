import "zone.js";
import "@angular/compiler";
import { WorldPlanner } from "./world";
import { matchDestination } from "./planner-api";
import { ChangeDetectorRef, Component, inject, OnInit } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import template from "./planner.html";
import {
  estimate,
  scenarios,
  formatMoney,
  Trip,
  Quote,
  Saving,
} from "./planner-api";

@Component({
  selector: "travel-app",
  standalone: true,
  imports: [FormsModule, WorldPlanner],
  template,
})
class PlannerComponent implements OnInit {
  readonly destinations = [
    { id: "GOA", name: "Goa", terrain: "Coast", marker: "◒" },
    { id: "JAIPUR", name: "Jaipur", terrain: "City", marker: "◇" },
    { id: "MUNNAR", name: "Munnar", terrain: "Hills", marker: "△" },
  ];
  draft: Trip = { destination: "GOA", nights: 3, people: 2, budget: 25000 };
  submitted?: Trip;
  quote?: Quote;
  options: Saving[] = [];
  busy = false;
  analysing = false;
  error = "";
  analysisError = "";
  message = "";
  saved: Trip[] = [];
  money = formatMoney;
  readonly Math = Math;
  private generation = 0;
  private readonly view = inject(ChangeDetectorRef);

  interests = "";
  matchMessage = "";
  matching = false;

  async findDestination() {
    const text = this.interests.trim();
    if (!text || this.matching) return;
    this.matching = true;
    try {
      const result = await matchDestination(text);
      if (result.destination) {
        this.draft = { ...this.draft, destination: result.destination };
        this.matchMessage =
          this.name(result.destination) +
          " matches " +
          result.terms.join(", ") +
          ".";
        await this.calculate();
      } else {
        this.matchMessage =
          "Try a more specific interest, such as forts, beaches or tea plantations.";
      }
    } catch {
      this.matchMessage =
        "Matching is unavailable. Choose a destination below.";
    } finally {
      this.matching = false;
      this.view.markForCheck();
    }
  }

  ngOnInit() {
    try {
      const value: unknown = JSON.parse(
        localStorage.getItem("travelbudget.trips.v1") || "[]",
      );
      if (Array.isArray(value))
        this.saved = value.filter((trip) => this.valid(trip)).slice(0, 8);
    } catch {
      /* Browser storage is optional. */
    }
    void this.calculate();
  }

  name(id: string) {
    return this.destinations.find((place) => place.id === id)?.name || id;
  }

  valid(trip: Trip) {
    const inRange = (number: number, maximum: number) =>
      Number.isInteger(number) && number >= 1 && number <= maximum;
    return (
      trip &&
      this.destinations.some((place) => place.id === trip.destination) &&
      inRange(trip.nights, 21) &&
      inRange(trip.people, 12) &&
      inRange(trip.budget, 10000000)
    );
  }

  async calculate() {
    const version = ++this.generation;
    this.error = "";
    this.message = "";
    this.analysisError = "";
    this.options = [];
    this.quote = undefined;
    this.analysing = false;
    this.busy = false;
    if (!this.valid(this.draft)) {
      this.error =
        "Enter 1–21 nights, 1–12 travellers and a group budget between ₹1 and ₹1 crore. Use whole numbers.";
      return;
    }
    const trip = { ...this.draft };
    this.busy = true;
    try {
      const result = await estimate(trip);
      if (version !== this.generation) return;
      this.submitted = trip;
      this.quote = result;
      this.busy = false;
      this.analysing = true;
      this.view.markForCheck();
      const options = await scenarios(trip);
      if (version === this.generation) this.options = options;
    } catch (failure) {
      if (version !== this.generation) return;
      const detail =
        failure instanceof Error ? failure.message : "Please retry.";
      if (this.quote) this.analysisError = detail;
      else this.error = detail;
    } finally {
      if (version === this.generation) {
        this.busy = false;
        this.analysing = false;
        this.view.markForCheck();
      }
    }
  }

  breakdown(quote: Quote) {
    return Object.entries(quote.costs).map(([key, amount]) => ({
      label: (
        {
          stay: "Accommodation",
          food: "Food",
          transport: "Local transport",
          activities: "Activities",
          reserve: "Contingency",
        } as Record<string, string>
      )[key],
      amount,
      percentage: (100 * amount) / quote.total,
    }));
  }

  save() {
    if (!this.submitted) return;
    const trip = this.submitted;
    const updated = [
      trip,
      ...this.saved.filter(
        (item) => JSON.stringify(item) !== JSON.stringify(trip),
      ),
    ].slice(0, 8);
    try {
      localStorage.setItem("travelbudget.trips.v1", JSON.stringify(updated));
      this.saved = updated;
      this.message = "Saved on this device.";
    } catch {
      this.message = "This browser could not save your plan.";
    }
  }

  reopen(trip: Trip) {
    this.draft = { ...trip };
    void this.calculate();
    document.querySelector("#planner")?.scrollIntoView();
  }
}
bootstrapApplication(PlannerComponent).catch((error) =>
  console.error("Planner startup failed", error),
);
