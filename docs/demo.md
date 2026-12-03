# Demo

A 5 minute walk through Furever Near on the live site, for the dry run and the final demo.

| What | Where |
|---|---|
| Web app | https://project03-web.onrender.com |
| API health | https://project03-api.onrender.com/actuator/health |
| API docs (Swagger) | https://project03-api.onrender.com/swagger-ui.html |
| Release | `v0.4.0` |
| Deploy, rollback, secrets, logs | [runbook.md](runbook.md) |

## Before you start (5 minutes before)

1. Open the API health link. Free Render services sleep after 15 minutes, so the first request can
   take about a minute. Wait until it shows `"status":"UP"`.
2. Open the web app and sign in once with the account you will demo with.
3. Make that account an admin (runbook, "Make or revoke an admin"), then sign out and sign in again,
   because the role is read at sign in.
4. Have a second browser (or a private window) ready for a normal user.

## Script

| # | Story | Do this | You should see |
|---|---|---|---|
| 1 | S1, S2 | On the login page, sign in with GitHub or Google | The search page, "Pets near you" |
| 2 | S5 | Enter ZIP `93955`, distance `25`, press Search | Real pets from Rescue Groups. Use the All, Cats and Dogs tabs to filter |
| 3 | S10 | Press **Admin**, then **+ New shelter**. Name `Demo Shelter`, ZIP `93955` | The shelter in the list |
| 4 | S10 | Open the shelter, add your own account as staff, then reload the page | A **My shelter** button on the search page |
| 5 | S7 | Press **My shelter**, then **New post**. Fill in a name, species and age, then save | The post under **Available** |
| 6 | S6 | Open the post | Its photo (or "No photo yet"), facts, shelter and status |
| 7 | S8 | Press the heart, go back, open **Favorites** | The pet in Favorites |
| 8 | S9 | Open the pet again and send a message in **Ask about** | "Message sent" |
| 9 | S7 | In **My shelter**, press **Mark adopted** on the post | The post moves to **Adopted**, and its page has no Ask about box |
| 10 | Roles | In the second browser, sign in as a normal user | No Admin or My shelter button |

## Known issues

- Search results come from Rescue Groups, but the post page, favorites and inquiries use our own
  posts. So opening a pet from search shows "no longer available" (or the wrong post if the ids
  match). In the demo, open posts from **My shelter** or **Favorites**.
- Search shows every distance as 0 mi, every shelter as "Rescue Groups shelter", some species wrong,
  and HTML like `&nbsp;` in descriptions.
- Our own shelter posts don't show in search yet.
- Profile update and delete account (S3, S4) are not in the app yet.
- The first request after a quiet period is slow (free Render plan).

## Scenario cards

| Card | Where the steps are |
|---|---|
| A non-owner tries to change a post and gets 403 | In Swagger, sign in as the normal user and call `PATCH /posts/{postId}` on the demo post |
| Roll back a bad release | "Roll back to the previous release" |
| Show health and a request log line | "Logs and health" |
| Revoke an admin, then their next request is 403 | "Make or revoke an admin" (they must sign in again) |
| Rotate a secret | "Rotate a secret" |
| The database is unreachable | "Database unreachable" |
