package edu.csumb.api.inquiry;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;

import edu.csumb.api.ApiIntegrationTest;
import io.restassured.http.ContentType;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

// Tests for POST /posts/{postId}/inquiries and GET /inquiries (S9).
class InquiryControllerTest extends ApiIntegrationTest {

    private long adopterId;
    private String adopter;
    private String otherAdopter;
    private long luna;
    private long max;

    // Adds a shelter with two pets, and two adopters who can each sign in.
    @BeforeEach
    void addPetsAndAdopters() {
        addZip("93933", 36.6536, -121.7968);
        long shelterId = addShelter("Monterey Shelter", "93933");
        luna = addPost(shelterId, "Luna", "CAT");
        max = addPost(shelterId, "Max", "DOG");

        adopterId = addUser("adopter@example.com");
        long otherAdopterId = addUser("other@example.com");
        adopter = tokenFor(adopterId);
        otherAdopter = tokenFor(otherAdopterId);
    }

    // Sends a message about a post as this user, and returns the response's status code.
    private int send(String token, long postId, String message) {
        return given().auth().oauth2(token).contentType(ContentType.JSON).body(Map.of("message", message))
                .when().post("/posts/" + postId + "/inquiries")
                .then().extract().statusCode();
    }

    // How many inquiries rows there are in the database.
    private int inquiryCount() {
        return jdbc.queryForObject("SELECT count(*) FROM inquiries", Integer.class);
    }

    @Test
    void sendingSavesItAndShowsItUnderMyInquiries() {
        given().auth().oauth2(adopter).contentType(ContentType.JSON)
                .body(Map.of("message", "  Is she good with cats?  "))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(201)
                .body("id", notNullValue())
                .body("postId", equalTo((int) luna))
                .body("postName", equalTo("Luna"))
                // The spaces around the message are trimmed before it's saved
                .body("message", equalTo("Is she good with cats?"))
                .body("fromEmail", equalTo("adopter@example.com"))
                .body("createdAt", notNullValue());

        given().auth().oauth2(adopter)
                .when().get("/inquiries")
                .then().statusCode(200)
                .body("page", equalTo(0))
                .body("size", equalTo(20))
                .body("totalElements", equalTo(1))
                .body("content.message", contains("Is she good with cats?"))
                .body("content[0].postName", equalTo("Luna"));
    }

    @Test
    void emptyOrBlankMessageIs400AndNothingIsSaved() {
        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of("message", "   "))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo("Message can't be empty"));

        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of())
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(400)
                .body("detail", equalTo("Message can't be empty"));

        assertEquals(0, inquiryCount());
    }

    @Test
    void tooLongMessageIs400() {
        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of("message", "a".repeat(1001)))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(400)
                .body("detail", equalTo("Message must be 1000 characters or less"));

        assertEquals(0, inquiryCount());
    }

    @Test
    void missingPostIs404() {
        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of("message", "Hi!"))
                .when().post("/posts/999/inquiries")
                .then().statusCode(404)
                .contentType("application/problem+json")
                .body("detail", equalTo("This post is no longer available"));
    }

    // The app hides the Ask box on adopted pets, so the API must also say no to a direct call.
    @Test
    void adoptedPetIs400AndNothingIsSaved() {
        jdbc.update("UPDATE adoption_posts SET status = 'ADOPTED' WHERE id = ?", luna);

        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of("message", "Is she still here?"))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo("This pet has already been adopted"));

        assertEquals(0, inquiryCount());
    }

    // Ownership test: each user only ever sees the inquiries they sent.
    @Test
    void usersOnlySeeTheirOwnInquiries() {
        assertEquals(201, send(adopter, luna, "About Luna"));
        assertEquals(201, send(otherAdopter, max, "About Max"));

        given().auth().oauth2(adopter)
                .when().get("/inquiries")
                .then().statusCode(200)
                .body("content.message", contains("About Luna"));

        given().auth().oauth2(otherAdopter)
                .when().get("/inquiries")
                .then().statusCode(200)
                .body("content.message", contains("About Max"));
    }

    @Test
    void newestFirstAndPagesWork() {
        assertEquals(201, send(adopter, luna, "First"));
        assertEquals(201, send(adopter, max, "Second"));

        given().auth().oauth2(adopter)
                .when().get("/inquiries?page=0&size=1")
                .then().statusCode(200)
                .body("totalElements", equalTo(2))
                .body("totalPages", equalTo(2))
                .body("content.message", contains("Second"));

        given().auth().oauth2(adopter)
                .when().get("/inquiries?page=1&size=1")
                .then().statusCode(200)
                .body("content.message", contains("First"));
    }

    @Test
    void noInquiriesGivesAnEmptyPage() {
        given().auth().oauth2(adopter)
                .when().get("/inquiries")
                .then().statusCode(200)
                .body("totalElements", equalTo(0))
                .body("content", empty());
    }

    @Test
    void badPageAndSizeAre400() {
        given().auth().oauth2(adopter)
                .when().get("/inquiries?page=-1&size=51")
                .then().statusCode(400)
                .body("detail", equalTo("Page must be 0 or more; Size must be between 1 and 50"));
    }

    // A deleted user's token still works until it expires, so sending must answer 401, not a database error.
    @Test
    void deletedUserGets401() {
        jdbc.update("DELETE FROM users WHERE id = ?", adopterId);

        given().auth().oauth2(adopter).contentType(ContentType.JSON).body(Map.of("message", "Hi!"))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(401);

        assertEquals(0, inquiryCount());
    }

    @Test
    void noTokenIs401() {
        given().contentType(ContentType.JSON).body(Map.of("message", "Hi!"))
                .when().post("/posts/" + luna + "/inquiries")
                .then().statusCode(401);
        given().when().get("/inquiries").then().statusCode(401);

        assertEquals(0, inquiryCount());
    }
}