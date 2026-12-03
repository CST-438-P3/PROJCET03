package edu.csumb.api.error;

import org.springframework.beans.TypeMismatchException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Turns our own exceptions into RFC 9457 problem responses, the Problem schema in openapi.yaml.
 * Only ApiException and a wrongly typed parameter are mapped, so a bug elsewhere stays a 500 and its message is
 * not shown to clients. It runs before Spring's own problem-details handler (spring.mvc.problemdetails), which
 * would otherwise answer a type mismatch first with its own wording.
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice
public class ApiExceptionHandler {

    /** Answers with the exception's status, the status's standard title, and the exception's message. */
    @ExceptionHandler(ApiException.class)
    public ProblemDetail handle(ApiException e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(e.getStatus(), e.getMessage());
        problem.setTitle(e.getStatus().getReasonPhrase());
        return problem;
    }

    /**
     * A query or path value that isn't the right type, like ?page=abc or /posts/x, gets the same Problem body as our
     * own 400s instead of Spring's default. Only the parameter's name is shown, never the value or the Java type.
     */
    @ExceptionHandler(TypeMismatchException.class)
    public ProblemDetail handle(TypeMismatchException e) {
        return handle(new BadRequestException(e.getPropertyName() + " must be a number"));
    }
}
