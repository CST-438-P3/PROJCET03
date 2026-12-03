package edu.csumb.api.inquiry.service;

import edu.csumb.api.error.BadRequestException;
import edu.csumb.api.error.NotFoundException;
import edu.csumb.api.inquiry.Inquiry;
import edu.csumb.api.inquiry.InquiryPage;
import edu.csumb.api.inquiry.InquiryRepository;
import edu.csumb.api.inquiry.InquiryResponse;
import edu.csumb.api.post.AdoptionPost;
import edu.csumb.api.post.PostRepository;
import edu.csumb.api.post.PostStatus;
import edu.csumb.api.user.User;
import edu.csumb.api.user.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Sends inquiries and lists the ones a user sent.
 * Every method takes the signed-in user's id from their token, so a user can only send as themselves
 * and only see their own inquiries. There is no way to pass in someone else's id.
 */
@Service
public class InquiryService {

    private final InquiryRepository inquiries;
    private final PostRepository posts;
    private final UserRepository users;

    /** Creates the service with the repositories it reads and writes. */
    public InquiryService(InquiryRepository inquiries, PostRepository posts, UserRepository users) {
        this.inquiries = inquiries;
        this.posts = posts;
        this.users = users;
    }

    /**
     * Sends a message about a post from this user. Throws 400 for an empty message or an adopted pet,
     * 404 when the post is gone, 401 when the user was deleted but their token hasn't expired yet.
     */
    @Transactional
    public InquiryResponse send(long userId, long postId, String message) {
        String checkedMessage = InquiryRules.checkMessage(message);
        AdoptionPost post = posts.findById(postId)
                .orElseThrow(() -> new NotFoundException("This post is no longer available"));
        // The app hides the Ask box on adopted pets, but someone could still call the API directly.
        if (post.getStatus() == PostStatus.ADOPTED) {
            throw new BadRequestException("This pet has already been adopted");
        }
        User sender = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again"));

        Inquiry saved = inquiries.save(new Inquiry(userId, postId, checkedMessage));
        return toResponse(saved, post.getName(), sender);
    }

    /** Returns one page of the inquiries this user sent, newest first. */
    @Transactional(readOnly = true)
    public InquiryPage listMine(long userId, int page, int size) {
        InquiryRules.checkPage(page, size);
        Page<Inquiry> found = inquiries.findByUserId(userId,
                PageRequest.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))));

        // Look up every post on this page in one query, instead of one query per inquiry.
        List<Long> postIds = found.getContent().stream().map(Inquiry::getPostId).distinct().toList();
        Map<Long, String> postNames = posts.findAllById(postIds).stream()
                .collect(Collectors.toMap(AdoptionPost::getId, AdoptionPost::getName));
        // Every inquiry here is from the same user, so look them up once.
        User sender = users.findById(userId).orElse(null);

        List<InquiryResponse> content = found.getContent().stream()
                .map(inquiry -> toResponse(inquiry, postNames.get(inquiry.getPostId()), sender))
                .toList();
        return new InquiryPage(page, size, found.getTotalElements(), found.getTotalPages(), content);
    }

    // Builds the response for one inquiry. sender can be null, which leaves the "from" fields out.
    private static InquiryResponse toResponse(Inquiry inquiry, String postName, User sender) {
        return new InquiryResponse(
                inquiry.getId(),
                inquiry.getPostId(),
                postName,
                sender == null ? null : sender.getDisplayName(),
                sender == null ? null : sender.getEmail(),
                inquiry.getMessage(),
                inquiry.getCreatedAt());
    }
}