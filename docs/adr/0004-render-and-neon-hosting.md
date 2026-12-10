# 4. Host on Render with a Neon database

- Date: 2026-11-05
- Status: Accepted

## Context
We need the API, the web app and Postgres live on public URLs for the dry run and the final demo, on
free plans, with secrets kept out of the repo.

## Decision
Run the API as a Render Docker web service and the Expo web build as a Render static site, both from
`render.yaml` (a Render Blueprint). Use Neon for Postgres; Flyway migrates it when the API starts.
Secrets are Render environment variables, and Render generates `JWT_SECRET`.
Code: [#8](https://github.com/CST-438-P3/PROJCET03/pull/8) (API and Neon), [#60](https://github.com/CST-438-P3/PROJCET03/pull/60) (Blueprint with the web app).

## Consequences
One file describes production, and deploys and rollbacks are done in Render (see the runbook). The free
API sleeps after 15 idle minutes, so the first request can take about a minute; a scheduled health
ping ([#67](https://github.com/CST-438-P3/PROJCET03/pull/67)) keeps it awake most of the time.
