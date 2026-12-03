package edu.csumb.api.shelter;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.equalTo;

import edu.csumb.api.ApiIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** GET /shelters/mine: the shelters the signed-in user is staff for (S7). */
class MyShelterTest extends ApiIntegrationTest {

    private long staffUser;
    private long monterey;

    /** Makes one user staff for two shelters, out of name order, and another user staff for a third shelter. */
    @BeforeEach
    void addStaffShelters() {
        addZip("93933", 36.6536, -121.7968);
        long salinas = addShelter("Salinas Animal Services", "93933");
        monterey = addShelter("Monterey Shelter", "93933");
        long carmel = addShelter("Carmel Pet Rescue", "93933");
        staffUser = addUser("staff@example.com");
        addStaff(staffUser, salinas);
        addStaff(staffUser, monterey);
        addStaff(addUser("other@example.com"), carmel);
    }

    /** Carmel belongs to the other user, so it must not show up, and the list is sorted by name. */
    @Test
    void listsOnlyMyShelters() {
        given().auth().oauth2(tokenFor(staffUser))
            .when().get("/shelters/mine")
            .then().statusCode(200)
            .body("size()", equalTo(2))
            .body("name", contains("Monterey Shelter", "Salinas Animal Services"))
            .body("[0].id", equalTo((int) monterey));
    }

    @Test
    void notStaffAnywhereGivesAnEmptyList() {
        given().auth().oauth2(tokenFor(addUser("adopter@example.com")))
            .when().get("/shelters/mine")
            .then().statusCode(200)
            .body("size()", equalTo(0));
    }

    @Test
    void noTokenIs401() {
        given().when().get("/shelters/mine").then().statusCode(401);
    }
}
