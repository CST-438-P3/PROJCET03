package edu.csumb.api.user;

import edu.csumb.api.auth.AuthController.UserResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** GET and DELETE /users/me from openapi.yaml (S1, S2, S4). */
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    /** The signed-in user's own account. A valid token for a deleted user is 401: that session is over. */
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return users.findById(Long.parseLong(jwt.getSubject()))
                .map(UserResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again"));
    }

    /**
     * Deletes the signed-in user's account. The id comes from the token, so nobody can delete someone else.
     * The database cascades to identities, shelter_staff, favorites and inquiries (V1__init.sql), and the
     * JWT decoder rejects tokens for users that no longer exist, so the old token is 401 from now on.
     */
    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMe(@AuthenticationPrincipal Jwt jwt) {
        users.deleteById(Long.parseLong(jwt.getSubject()));
    }
}
