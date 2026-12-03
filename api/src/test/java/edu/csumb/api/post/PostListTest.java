package edu.csumb.api.post;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.nullValue;

import edu.csumb.api.ApiIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** GET /posts: one page of posts, newest first, filtered by shelter and status (S7). */
class PostListTest extends ApiIntegrationTest {

    private long shelterA;
    private long shelterB;
    private String user;

    /** Adds two shelters with posts made one day apart, so newest first has a clear order. */
    @BeforeEach
    void addPosts() {
        addZip("93933", 36.6536, -121.7968);
        shelterA = addShelter("Monterey Shelter", "93933");
        shelterB = addShelter("Salinas Animal Services", "93933");
        addPostOn(shelterA, "Mochi", "CAT", "AVAILABLE", 3);
        addPostOn(shelterA, "Max", "DOG", "ADOPTED", 2);
        addPostOn(shelterA, "Luna", "CAT", "AVAILABLE", 1);
        addPostOn(shelterB, "Rex", "DOG", "AVAILABLE", 0);
        user = tokenFor(addUser("adopter@example.com"));
    }

    /** Adds a post with this status, made this many days ago. */
    private void addPostOn(long shelterId, String name, String species, String status, int daysAgo) {
        long id = addPost(shelterId, name, species);
        jdbc.update("UPDATE adoption_posts SET status = ?, created_at = now() - make_interval(days => ?) WHERE id = ?",
            status, daysAgo, id);
    }

    @Test
    void listsEveryPostNewestFirst() {
        given().auth().oauth2(user)
            .when().get("/posts")
            .then().statusCode(200)
            .body("page", equalTo(0))
            .body("size", equalTo(20))
            .body("totalElements", equalTo(4))
            .body("totalPages", equalTo(1))
            .body("content.name", contains("Rex", "Luna", "Max", "Mochi"))
            .body("content[0].shelter.name", equalTo("Salinas Animal Services"))
            // The list doesn't look up hearts, and PostResponse leaves out null fields, so favorite is not there.
            .body("content[0].favorite", nullValue());
    }

    @Test
    void listsOneShelterOnly() {
        given().auth().oauth2(user)
            .when().get("/posts?shelterId=" + shelterA)
            .then().statusCode(200)
            .body("totalElements", equalTo(3))
            .body("content.name", contains("Luna", "Max", "Mochi"))
            .body("content.shelter.id", contains((int) shelterA, (int) shelterA, (int) shelterA));
    }

    @Test
    void filtersByStatus() {
        given().auth().oauth2(user)
            .when().get("/posts?shelterId=" + shelterA + "&status=ADOPTED")
            .then().statusCode(200)
            .body("content.name", contains("Max"));
        given().auth().oauth2(user)
            .when().get("/posts?status=AVAILABLE")
            .then().statusCode(200)
            .body("content.name", contains("Rex", "Luna", "Mochi"));
    }

    @Test
    void secondPageHasTheRest() {
        given().auth().oauth2(user)
            .when().get("/posts?shelterId=" + shelterA + "&page=1&size=2")
            .then().statusCode(200)
            .body("page", equalTo(1))
            .body("size", equalTo(2))
            .body("totalElements", equalTo(3))
            .body("totalPages", equalTo(2))
            .body("content.name", contains("Mochi"));
    }

    @Test
    void shelterWithNoPostsGivesAnEmptyPage() {
        given().auth().oauth2(user)
            .when().get("/posts?shelterId=999")
            .then().statusCode(200)
            .body("totalElements", equalTo(0))
            .body("content.size()", equalTo(0));
    }

    /** PostRulesTest checks every bad value. This checks that one reaches the user as a 400 Problem. */
    @Test
    void badStatusIs400() {
        given().auth().oauth2(user)
            .when().get("/posts?status=SOLD")
            .then().statusCode(400)
            .body("detail", equalTo("Status must be AVAILABLE or ADOPTED"));
    }

    /** A value that isn't a number gets our Problem body too, not Spring's default 400. */
    @Test
    void pageThatIsNotANumberIs400() {
        given().auth().oauth2(user)
            .when().get("/posts?page=abc")
            .then().statusCode(400)
            .body("title", equalTo("Bad Request"))
            .body("detail", equalTo("page must be a number"));
    }

    @Test
    void noTokenIs401() {
        given().when().get("/posts").then().statusCode(401);
    }
}
