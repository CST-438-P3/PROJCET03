package edu.csumb.api.post;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

/** Reads and saves rows of adoption_posts. */
public interface PostRepository extends JpaRepository<AdoptionPost, Long>, JpaSpecificationExecutor<AdoptionPost> {

    /** One page of matching posts, loading each post's shelter in the same query instead of one query per post. */
    @Override
    @EntityGraph(attributePaths = "shelter")
    Page<AdoptionPost> findAll(Specification<AdoptionPost> spec, Pageable pageable);
}
