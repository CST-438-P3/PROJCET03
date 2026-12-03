package edu.csumb.api.inquiry.service;

import edu.csumb.api.error.BadRequestException;
import java.util.ArrayList;
import java.util.List;

/** Checks for sending and listing inquiries. Kept apart from the service so they are easy to unit test. */
public final class InquiryRules {

    /** Longest message, the same as maxLength in openapi.yaml and VARCHAR(1000) in the table. */
    public static final int MESSAGE_MAX_LENGTH = 1000;

    /** Most inquiries on one page of GET /inquiries, the same as the Size parameter's maximum in openapi.yaml. */
    public static final int PAGE_SIZE_MAX = 50;

    private InquiryRules() {
    }

    /**
     * Returns the message with the spaces around it removed, ready to save, or throws BadRequestException
     * with the PRD's wording when it is missing, only spaces, or too long.
     */
    public static String checkMessage(String message) {
        String trimmed = message == null ? "" : message.strip();
        if (trimmed.isEmpty()) {
            throw new BadRequestException("Message can't be empty");
        }
        // Count characters the way Postgres does, so an emoji only counts as one and can't pass here then fail on save.
        if (trimmed.codePointCount(0, trimmed.length()) > MESSAGE_MAX_LENGTH) {
            throw new BadRequestException("Message must be " + MESSAGE_MAX_LENGTH + " characters or less");
        }
        return trimmed;
    }

    /** Checks the page and size of GET /inquiries, or throws BadRequestException listing every problem. */
    public static void checkPage(int page, int size) {
        List<String> errors = new ArrayList<>();
        if (page < 0) {
            errors.add("Page must be 0 or more");
        }
        if (size < 1 || size > PAGE_SIZE_MAX) {
            errors.add("Size must be between 1 and " + PAGE_SIZE_MAX);
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException(String.join("; ", errors));
        }
    }
}