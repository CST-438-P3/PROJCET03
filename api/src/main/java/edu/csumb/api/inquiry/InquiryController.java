package edu.csumb.api.inquiry;

import edu.csumb.api.inquiry.service.InquiryService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** POST /posts/{postId}/inquiries and GET /inquiries from openapi.yaml. */
@RestController
public class InquiryController {

    private final InquiryService inquiryService;

    /** Creates the controller with the service that does the work. */
    public InquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    /** Sends a message about a post to its shelter, from the signed-in user. */
    @PostMapping("/posts/{postId}/inquiries")
    @ResponseStatus(HttpStatus.CREATED)
    public InquiryResponse send(@AuthenticationPrincipal Jwt jwt, @PathVariable long postId,
                                @RequestBody InquiryRequest request) {
        return inquiryService.send(userId(jwt), postId, request.message());
    }

    /** Returns one page of the inquiries the signed-in user sent, newest first. */
    @GetMapping("/inquiries")
    public InquiryPage listMine(@AuthenticationPrincipal Jwt jwt,
                                @RequestParam(defaultValue = "0") int page,
                                @RequestParam(defaultValue = "20") int size) {
        return inquiryService.listMine(userId(jwt), page, size);
    }

    // The signed-in user's id, which the API puts in the token's subject.
    private static long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }
}