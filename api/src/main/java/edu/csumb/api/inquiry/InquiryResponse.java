package edu.csumb.api.inquiry;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;

/**
 * One inquiry as the API sends it, the Inquiry schema in openapi.yaml.
 * fromDisplayName and fromEmail are the sender's, so shelter staff can answer by email (there are no in-app replies).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record InquiryResponse(
        long id,
        long postId,
        String postName,
        String fromDisplayName,
        String fromEmail,
        String message,
        OffsetDateTime createdAt) {
}