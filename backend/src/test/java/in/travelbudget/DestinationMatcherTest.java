package in.travelbudget;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DestinationMatcherTest {
    private final DestinationMatcher matcher = new DestinationMatcher();

    @Test
    void matchesInterestsAndAbstainsForUnknownWords() {
        assertEquals(Destination.JAIPUR, matcher.match("I enjoy architecture and forts").destination());
        assertEquals(Destination.MUNNAR, matcher.match("tea gardens in the hills").destination());
        assertEquals(Destination.GOA, matcher.match("beach and seafood").destination());
        assertNull(matcher.match("xyz").destination());
    }
}
