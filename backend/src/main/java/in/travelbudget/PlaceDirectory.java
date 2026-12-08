package in.travelbudget;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
class PlaceDirectory {
    record Place(String name, String address, String kind, double latitude, double longitude) {}
    enum Category {
        HOTEL("Hotel"), RENTAL("Rental Cars"), SIGHT("Tourist Attraction");
        final String search;
        Category(String search) { this.search = search; }
    }

    private final RestClient client;

    PlaceDirectory() {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(7000);
        client = RestClient.builder().requestFactory(factory).build();
    }

    @GetMapping("/api/places")
    List<Place> nearby(@RequestParam Category category,
                       @RequestParam @DecimalMin("-90") @DecimalMax("90") double lat,
                       @RequestParam @DecimalMin("-180") @DecimalMax("180") double lon) {
        if (!Double.isFinite(lat) || !Double.isFinite(lon)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        double width = 0.09 / Math.max(0.2, Math.cos(Math.toRadians(lat)));
        String extent = Math.max(-180, lon-width) + "," + Math.max(-90,lat-0.09)
                + "," + Math.min(180,lon+width) + "," + Math.min(90,lat+0.09);
        URI uri = UriComponentsBuilder.fromUriString("https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates")
                .queryParam("f","json").queryParam("category", category.search)
                .queryParam("location",lon+","+lat).queryParam("searchExtent",extent)
                .queryParam("outFields","PlaceName,Place_addr,Type").queryParam("maxLocations",12)
                .build().encode().toUri();
        try {
            JsonNode response = client.get().uri(uri).retrieve().body(JsonNode.class);
            if (response == null || !response.path("candidates").isArray())
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
            List<Place> places = new ArrayList<>();
            for (JsonNode candidate : response.path("candidates")) {
                var attrs = candidate.path("attributes");
                var location = candidate.path("location");
                if (!location.path("x").isNumber() || !location.path("y").isNumber()) continue;
                places.add(new Place(attrs.path("PlaceName").asText(candidate.path("address").asText()),
                        attrs.path("Place_addr").asText(), attrs.path("Type").asText(category.search),
                        location.path("y").asDouble(), location.path("x").asDouble()));
            }
            return places;
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Place directory unavailable",e);
        }
    }
}
