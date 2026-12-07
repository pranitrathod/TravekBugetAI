package in.travelbudget;

/** Illustrative INR rates. Rooms are shared by up to two guests. */
public enum Destination {
    GOA(2300, 650, 350, 400),
    JAIPUR(1700, 500, 250, 350),
    MUNNAR(2100, 450, 400, 250);

    final int room, meals, localTravel, activities;

    Destination(int room, int meals, int localTravel, int activities) {
        this.room = room;
        this.meals = meals;
        this.localTravel = localTravel;
        this.activities = activities;
    }
}
