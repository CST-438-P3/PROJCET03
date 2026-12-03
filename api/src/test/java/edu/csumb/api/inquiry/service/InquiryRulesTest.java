package edu.csumb.api.inquiry.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import edu.csumb.api.error.BadRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

// Unit tests for the inquiry checks
class InquiryRulesTest {

    // Runs checkMessage and returns the 400 message it throws.
    private static String messageError(String message) {
        return assertThrows(BadRequestException.class, () -> InquiryRules.checkMessage(message)).getMessage();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   ", "\n\t "})
    void emptyMessagesAreRejected(String message) {
        assertEquals("Message can't be empty", messageError(message));
    }

    @Test
    void spacesAroundTheMessageAreTrimmed() {
        assertEquals("Is she good with cats?", InquiryRules.checkMessage("  Is she good with cats?\n"));
    }

    @Test
    void exactlyTheLimitIsAllowedAndOneMoreIsNot() {
        assertDoesNotThrow(() -> InquiryRules.checkMessage("a".repeat(1000)));
        assertEquals("Message must be 1000 characters or less", messageError("a".repeat(1001)));
    }

    @Test
    void emojiCountAsOneCharacterLikePostgres() {
        // Each emoji is two Java chars but one character to Postgres, so 1000 of them still fit
        assertDoesNotThrow(() -> InquiryRules.checkMessage("🐶".repeat(1000)));
    }

    @Test
    void goodPageAndSizePass() {
        assertDoesNotThrow(() -> InquiryRules.checkPage(0, 1));
        assertDoesNotThrow(() -> InquiryRules.checkPage(3, 50));
    }

    @Test
    void badPageAndSizeListEveryProblem() {
        BadRequestException e = assertThrows(BadRequestException.class, () -> InquiryRules.checkPage(-1, 0));
        assertEquals("Page must be 0 or more; Size must be between 1 and 50", e.getMessage());
    }
}