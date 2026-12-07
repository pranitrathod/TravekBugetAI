package in.travelbudget;

import org.springframework.stereotype.Service;

@Service
public class BudgetPlanner {
    public Estimate estimate(Trip trip) {
        Destination rates = trip.destination();
        int rooms = (trip.people() + 1) / 2;
        int guestDays = trip.people() * (trip.nights() + 1);
        int stay = rooms * trip.nights() * rates.room;
        int food = guestDays * rates.meals;
        int transport = guestDays * rates.localTravel;
        int activities = guestDays * rates.activities;
        int reserve = Math.ceilDiv(stay + food + transport + activities, 10);
        return new Estimate(stay, food, transport, activities, reserve);
    }
}
