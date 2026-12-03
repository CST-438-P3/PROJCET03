package edu.csumb.api.db;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import edu.csumb.api.ApiIntegrationTest;
import org.junit.jupiter.api.Test;

/** V2__seed_zip_codes.sql: a fresh database already knows US ZIP codes, so admins can create shelters. */
class ZipCodeSeedTest extends ApiIntegrationTest {

    @Test
    void migrationsLoadUsZipCodes() {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM zip_codes", Integer.class);
        assertTrue(count > 40_000, "expected every US ZIP code, got " + count);
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM zip_codes WHERE zip = '93955'", Integer.class));
    }

    /** 93955 (Seaside) is never added by a test, so this only works because of the seed. */
    @Test
    void adminCreatesAShelterWithASeededZipCode() {
        String admin = tokenFor(addUser("admin@example.com"), "ADMIN");
        given().auth().oauth2(admin)
            .contentType("application/json")
            .body("""
                {"name": "Seaside Rescue", "address": "1 Main St", "zip": "93955", "phone": "831-555-0101"}
                """)
            .when().post("/admin/shelters")
            .then().statusCode(201)
            .body("zip", equalTo("93955"));
    }
}
