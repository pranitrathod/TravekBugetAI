package in.travelbudget;

public record Estimate(int stay, int food, int transport, int activities, int reserve) {
    public int total() {
        return stay + food + transport + activities + reserve;
    }
}
