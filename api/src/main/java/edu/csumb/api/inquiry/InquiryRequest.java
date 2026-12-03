package edu.csumb.api.inquiry;

/** The body of POST /posts/{postId}/inquiries, the InquiryCreate schema in openapi.yaml. */
public record InquiryRequest(String message) {
}