package edu.csumb.api.inquiry;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

/** Reads and saves rows of inquiries. */
public interface InquiryRepository extends JpaRepository<Inquiry, Long> {

    /** One page of the inquiries this user sent. The caller picks the order through the Pageable. */
    Page<Inquiry> findByUserId(long userId, Pageable pageable);
}