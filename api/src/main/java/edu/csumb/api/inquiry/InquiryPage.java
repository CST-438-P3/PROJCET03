package edu.csumb.api.inquiry;

import java.util.List;

/** One page of inquiries, page should start at 0. */
public record InquiryPage(int page, int size, long totalElements, int totalPages, List<InquiryResponse> content) {
}