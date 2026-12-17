# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React route components for the four capabilities and keep API access in the shared API client. Each component will own loading, empty, error, and rendered-data states, while routing and navigation remain in `App.tsx`.
- Logic tier decision: Use Express routes in `src/routes/api.ts` for `/api/*` and keep data validation and aggregation logic in `src/services/octofitService.ts`. Routes should translate invalid input and missing records into deliberate 4xx responses rather than allowing Mongoose cast or server errors.
- Data tier decision: Define required Mongoose schemas for users, teams, activities, and workouts in `src/models`, with ObjectId references and relationship defaults. Keep seed behavior in `src/scripts/seed.ts` idempotent: create or update known fixtures, preserve unrelated sentinel records, and return the same resulting counts on repeated runs.
- Activity tracking approach: On POST, validate the payload and both IDs before creating the activity. Verify that referenced user and team records exist, calculate positive points from valid activity minutes, set `occurredAt`, and expose consistent activity objects in both create and list responses.
- Team management approach: Require a team name and mascot, default members to an empty array, and accept member ObjectIds only for users that can be represented by the team model. POST creates a team with 201; invalid input returns 400; GET returns teams in the API's documented shape.
- Leaderboard approach: Aggregate `points` by each activity's team, look up team names, sort descending by total points, and assign a 1-based rank. Return an empty array when no activities exist.
- Workout suggestions approach: Find the user by email, match a workout to the user's recent activity or fitness goal, order the result predictably, and return an explanation in `reason`. Unknown emails return a deliberate 404 or other 4xx.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Intended result: Mongoose validation and default behavior pass, and seed updates known fixtures without deleting unrelated records or duplicating seeded records.
  - Failure meaning: A model is missing required fields/relationships/defaults, or seed behavior is not linked or idempotent.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Intended result: Activity and team validation/create/list behavior, leaderboard ranking, and workout suggestions pass.
  - Failure meaning: A route/service still has a placeholder, no implementation, invalid input handling, missing data aggregation, or an incorrect response shape.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Intended result: All capability routes render API data and expose accessible loading, empty, and error states.
  - Failure meaning: A component lacks fetching, response rendering, route wiring, or accessible state handling.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Intended result: TypeScript and backend types compile with no output errors.
  - Failure meaning: A backend implementation introduced an invalid type, import, or interface.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Intended result: React/TypeScript compiles and Vite produces a frontend bundle.
  - Failure meaning: A frontend implementation introduced an invalid type, import, route, or component API.
