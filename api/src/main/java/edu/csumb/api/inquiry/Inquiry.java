package edu.csumb.api.inquiry;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

/** One row of inquiries: a message a user sent to a shelter about one of its posts. */
@Entity
@Table(name = "inquiries")
public class Inquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The user who sent it. Stored as a plain id, since we only need the number here.
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    // The post it's about.
    @Column(name = "post_id", nullable = false, updatable = false)
    private Long postId;

    @Column(nullable = false, length = 1000)
    private String message;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    /** For JPA only. */
    protected Inquiry() {
    }

    /** A new inquiry from this user about this post. The message should already be checked by InquiryRules. */
    public Inquiry(long userId, long postId, String message) {
        this.userId = userId;
        this.postId = postId;
        this.message = message;
    }

    // Sets the time it was sent
    @PrePersist
    void onCreate() {
        createdAt = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getPostId() {
        return postId;
    }

    public String getMessage() {
        return message;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}