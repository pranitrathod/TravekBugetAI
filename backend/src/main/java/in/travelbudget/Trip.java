package in.travelbudget;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record Trip(
        @NotNull Destination destination,
        @Min(1) @Max(21) int nights,
        @Min(1) @Max(12) int people,
        @Min(1) @Max(10000000) int budget) {}
