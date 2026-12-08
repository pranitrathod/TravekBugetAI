import "zone.js";
import "@angular/compiler";
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { WorldPlanner } from "./world";
import template from "./planner.html";

@Component({ selector: "travel-app", standalone: true, imports: [WorldPlanner], template })
class TravelApp {}

bootstrapApplication(TravelApp).catch(error => console.error("Planner startup failed", error));
