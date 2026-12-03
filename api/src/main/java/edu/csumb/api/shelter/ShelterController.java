package edu.csumb.api.shelter;

import edu.csumb.api.shelter.service.ShelterService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** GET /shelters, GET /shelters/mine and GET /shelters/{shelterId} from openapi.yaml, for any signed-in user. */
@RestController
@RequestMapping("/shelters")
public class ShelterController {

    private final ShelterService shelterService;

    /** Creates the controller with the service that does the work. */
    public ShelterController(ShelterService shelterService) {
        this.shelterService = shelterService;
    }

    /** Returns one page of shelters, sorted by name. */
    @GetMapping
    public ShelterPage list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return shelterService.list(page, size);
    }

    /**
     * Returns the shelters the signed-in user is staff for (S7). The user comes from the token, never from the
     * request, so nobody can list another user's shelters. Spring matches /mine before /{shelterId}.
     */
    @GetMapping("/mine")
    public List<ShelterResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return shelterService.mine(Long.parseLong(jwt.getSubject()));
    }

    /** Returns one shelter. */
    @GetMapping("/{shelterId}")
    public ShelterResponse get(@PathVariable long shelterId) {
        return shelterService.get(shelterId);
    }
}
