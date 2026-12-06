# Club Hub

Club Hub is an all-in-one communication hub for college clubs. Each club gets its own page where students can find it, join it and stay in the loop, instead of club news being scattered across group texts, emails. The final version covers accounts, the club directory, creating a club, joining or leaving clubs and club announcements. The goal is to help Club organizers and members in College to have an easier time with communication within small groups while offering an anxiety free club browsing experience to decide what fits best for you.

# Why Use It
This project is used to build upon my experience in college and the issues I faced. The term "Networking" is thrown around constantly in all college programs but making friends and connections are two different things finding people interested in the same thing as you is hard nowadays this fixes that. The Club-Hub platform is going to help you connect with Career relevant groups and help grow your professional network locally.

## How it works
- **Accounts (CH1):** students sign up with a name, email and password. Passwords are hashed with bcrypt before they're stored, and logging in returns a JWT (login token) that the React app sends with every request. Signing up with an email that already exists, or logging in with the wrong info, shows an error message. This is to insure no vulnerabilities for specific user information throughout the platform with logged in users.
- **Club directory (CH2):** the home page lists every club with its name and short description, plus a search box. Clicking a club opens its page with the description and member list. This is to give students the ability for a remote club fair for people who couldnt attend the one their campus held or someone who might be socially anxious in group enviornments like that.
- **Join / leave (CH3):** a logged-in student clicks **Join club** and shows up in the member list right away. **Leave club** removes them. The directory marks clubs you've already joined. This will also allow users to Join multiple clubs without conflict.
- **Create a club (CH4):** any logged-in student can create a club with a name and description. The creator automatically becomes the club's owner and the club shows up in the directory. Im still considering reframing how this works because of official SGA paperwork I dont want not legally established student organizations on a platform meant for the school.
- **Announcements (CH7):** each club page has an announcements feed, newest first. Only the club's owner or officers see the box to post, and the server checks the role again so nobody can get around it. This replaces the group texts and emails club news usually gets lost in.
- **Data:** PostgreSQL stores `users`, `clubs`, `memberships` and `announcements`. `memberships` uses a composite primary key (user + club), so the database itself stops someone from joining the same club twice. Roles (`owner`, `officer`, `member`) decide who can post announcements. The clubs will also be able to link multiple clubs to individual users.
- **Errors:** every error from the API comes back as `{ "error": "message" }` with the matching status code (400, 401, 404, 409, 500), and the React app shows that message to the user. Reflecting what the actual error was weither its syntax errors a runtime error or a failed fetch of information.
- **Tests:** `npm test` runs the Jest unit and integration tests for the back end. GitHub Actions runs them on every pull request and Render only deploys once they pass (see CI/CD).

## Project Status

- Final version is live with accounts, the club directory, creating a club, join / leave and announcements.
- Sprint 1 (MVP), done: CH1 to CH4.
- Sprint 2 (Features), done: CH7 announcements. Events (CH5) and RSVPs (CH6) moved to future improvements.
- Sprint 3 (Testing & Deploy), done: CH9 tests and CH10 CI/CD. Polls (CH8) moved to future improvements.

## Tech Stack

<table>
<tr>
<td width="25%" valign="top"><strong>Planned Tech Stack</strong></td>
<td width="75%">
Front End- React (Vite), React Router and Axios<br>
  Back End- Node.js and Express REST API with officer role checks<br>
  Database- PostgreSQL (events, RSVPs, announcements and polls tables)<br>
  Testing- Jest + Supertest with integration tests against a real PostgreSQL database<br>
  Deployment- Docker + GitHub Actions + Render<br>
  AI- Continued use for help with major edge case bugs
</td>
</tr>
</table>

### Technology Decisions

The planned stack had Docker and Google Cloud. I deployed on Render instead because it's free, connects straight to GitHub and was what the cours used, so Docker wasn't needed. React Router was also dropped since the app only has a few pages and a simple page state was enough.

## Live Demo Links

Deployed URL (Render): https://club-hub-jbam.onrender.com

GitHub repo: https://github.com/Ronan-Chr/Club-Hub

Jira board (Sprints): https://ronan2249.atlassian.net/jira/software/projects/CH/boards/4

## Run Locally

You need Node.js 18 or newer. Install everything, build the React front end, then start the server:

```bash
npm install
npm run build
npm start
```

Then open:

```text
http://localhost:3000
```

You also need a PostgreSQL database. Copy `.env.example` to `.env` and put your database URL in `DATABASE_URL` and any long random text in `JWT_SECRET`. The server creates the tables from `server/src/db/schema.sql` when it starts.

### Dependencies

- **Server:** express, pg, bcryptjs, jsonwebtoken, dotenv
- **Client:** react, react-dom, axios, vite
- **Testing:** jest, supertest

## How to Use

1. Sign up with a name, email and password (8+ characters).
2. Create a club with a name and description. You become the owner.
3. Find clubs in the directory with the search bar and click one to open its page.
4. Click Join club or Leave club and the member list updates right away.

## Publish With Render

1. Push the code to the `main` branch on GitHub.
2. In Render, click `New` -> `PostgreSQL` to create the database and copy its URL.
3. Click `New` -> `Web Service`, pick this repository, set the build command to `npm install && npm run build` and the start command to `npm start`.
4. Add `DATABASE_URL` and `JWT_SECRET` under `Environment`, then deploy and open the Render URL.
5. Set Auto-Deploy to `After CI Checks Pass` so `main` only redeploys after GitHub Actions passes.

## Architecture

The app uses the **MVC** (Model-View-Controller) pattern so the data, the logic and the user interface are kept separate: React page -> `routes.js` -> controller -> model -> PostgreSQL.

- **Models** (`server/src/models/`): `userModel.js`, `clubModel.js` and `announcementModel.js` hold all the SQL, so nothing else talks to the database directly.
- **Views** (`client/src/pages/`): the React pages `Login`, `Directory`, `ClubPage` and `CreateClub`. They call the API through `api.js` (Axios).
- **Controllers** (`server/src/controllers/`): `authController.js` and `clubController.js` check the input, call the models and send back the response.
- **Middleware** (`server/src/middleware/auth.js`): checks the JWT login token before protected routes like joining or creating a club.

I picked raw SQL with `pg` over an ORM because I'm more comfortable with SQL, and one Render service serves both the API and the React app so there's only one URL.

### Database

![ER diagram](docs/er-diagram.png)

USERS, CLUBS, MEMBERSHIPS and ANNOUNCEMENTS are built. Events, RSVPs and polls are future improvements.

## Design Patterns

- **MVC (Model-View-Controller):** splits the app into models (SQL), controllers (logic) and React views. I chose it so each part has one job and I can change the database or the pages without breaking the other side.
- **Singleton (`server/src/db/pool.js`):** there is only one database connection pool, and every model imports that same one. I chose it because opening a new connection for every request is slow and Render's free database only allows a few connections.
- **Chain of Responsibility / Middleware (`server/src/middleware/auth.js`):** a request passes through `requireAuth` before it reaches the controller. If the login token is missing or wrong the chain stops there with a 401. I chose it so the login check is written once and added to any route that needs it, instead of repeated in every controller.

## API Documentation

All routes start with `/api`. Routes marked 🔒 need the header `Authorization: Bearer <token>`. Errors always come back as `{ "error": "message" }`.

| Method | Route | What it does | Responses |
|---|---|---|---|
| GET | `/health` | Checks the server and database | 200, 500 |
| POST | `/auth/signup` | Create an account `{ name, email, password }` | 201, 400, 409 |
| POST | `/auth/login` | Log in `{ email, password }`, returns a token | 200, 400, 401 |
| GET | `/auth/me` 🔒 | The logged-in user | 200, 401, 404 |
| GET | `/clubs` | Club directory with member counts | 200 |
| GET | `/clubs/:id` | One club with its member list | 200, 400, 404 |
| POST | `/clubs` 🔒 | Create a club `{ name, description }` | 201, 400, 409 |
| POST | `/clubs/:id/join` 🔒 | Join a club | 201, 400, 404, 409 |
| POST | `/clubs/:id/leave` 🔒 | Leave a club (owners can't) | 200, 400, 404 |
| GET | `/me/clubs` 🔒 | Ids of the clubs I've joined | 200 |
| GET | `/clubs/:id/announcements` | A club's announcements, newest first | 200, 400 |
| POST | `/clubs/:id/announcements` 🔒 | Post `{ body }` (owner or officer only) | 201, 400, 403 |

## Privacy

Passwords are hashed with bcrypt and never sent back by the API. Secrets like `JWT_SECRET` and the database URL live in environment variables, never in the code. No analytics or tracking is used.

## Development Check

Run the tests with:

```bash
npm test
```

The tests in `server/tests/` use Jest + Supertest. There are 46 tests:

- **Unit tests (33):** `auth.test.js`, `clubs.test.js` and `announcements.test.js` test each route and controller with the models faked, so they run fast without a database.
- **Integration tests (13):** `integration.test.js` runs the real routes, controllers and models against a real PostgreSQL database, from signing up through announcements to leaving a club. They also prove the database rules work (UNIQUE emails and club names, the membership primary key and foreign keys).
- **Error handling tests:** both kinds test the failures, not just the happy path: missing fields (400), wrong password and no login (401), a member posting an announcement (403), clubs that don't exist (404), duplicate emails, club names and joins (409).

The integration tests only run when `TEST_DATABASE_URL` points at an empty test database, because they wipe the tables first. Without it they skip and the 33 unit tests still run. They refuse to run against the Render database.

```powershell
$env:TEST_DATABASE_URL="postgresql://postgres:YOURPASSWORD@localhost:5432/clubhub_test"
npm test
```

**Coverage** (`npx jest --coverage` with the test database): about 87% of lines overall, 92% of the controllers, 96 to 100% of the club and announcement models and 100% of the routes and login middleware. The lowest file is `app.js`, since starting the server isn't tested.

## CI/CD

`.github/workflows/ci.yml` runs GitHub Actions on every pull request into `main` and every push to `main`:

1. Starts an empty PostgreSQL 16 database just for the tests
2. `npm install`
3. `npm test` (all 46 unit and integration tests)
4. `npm run build` (fails if the React app has an error)

If any step fails the pull request shows a red X and shouldn't be merged. Render's Auto-Deploy is set to **After CI Checks Pass**, so when a pull request is merged Render waits for the checks on `main` to pass and then deploys the new version automatically. Broken code never reaches the live site.

## Git Workflow

- `main` always holds working code.
- Every story gets its own feature branch (for example `feature/CH7-announcements`) with a small commit for each step.
- Each branch is merged into `main` through a pull request with a review after GitHub Actions passes.

## Monitoring and Error Handling

- **Health check:** `GET /api/health` returns `{ "status": "ok", "database": "connected" }`. Render calls it as the service's health check, so it can tell if the server or database goes down.
- **Logs and Events:** Render's Logs tab shows server errors (`console.error`) and the Events tab shows every deploy and if it passed or failed.
- **Error handler:** one error handler in `app.js` catches anything unexpected and sends `Something went wrong on the server.` instead of crashing or leaking details. Bad JSON gets a 400.
- **Safe start:** the server refuses to start without `DATABASE_URL` and `JWT_SECRET`, so it never runs without its secrets.
- **Front end:** every API error message is shown to the user on the page, and an expired login token is cleared when the app loads.

## Screens

### Club Directory

The home page lists every club with a search bar. Clubs you've joined are marked.
![Club directory](docs/screenshots/directory.png)

### Sign Up / Log In

Create an account or log in. Wrong info or a duplicate email shows an error.
![Sign up](docs/screenshots/signup.png)
![Login error](docs/screenshots/login-error.png)

### Club Page

Shows the club's description and member list with the Join / Leave button.
![Club page](docs/screenshots/club-page.png)

### Create a Club

Enter a name and description, and you become the club owner.
![Create club](docs/screenshots/create-club.png)

### Announcements

Owners and officers post updates, and every visitor sees them newest first.
![Announcements](docs/screenshots/announcements.png)

### Mobile

The main focus is to have a set view for the Webpage view on Desktop and then modify the front-end to work well with mobile phones.
![Mobile view](docs/screenshots/mobile.png)

## Troubleshooting

- **`Cannot find module`:** run `npm install`, then `npm run build`.
- **Blank page:** the React app isn't built yet, run `npm run build`.
- **`ECONNREFUSED 127.0.0.1:5432`:** PostgreSQL isn't running or `DATABASE_URL` in `.env` is wrong.
- **Port 3000 already in use:** set `PORT=3001` in `.env`.
- **"Session expired":** log out and log back in.
- **`The server does not support SSL connections`:** the test database is local, make sure the URL says `localhost`.
- **Integration tests show as skipped:** `TEST_DATABASE_URL` isn't set in that terminal.
- **Live site takes ~50 seconds to load:** Render's free plan sleeps when nobody uses it. Wait and refresh.
- **Pull request shows a red X:** open the Actions tab, click the failed run and read the step that failed.

## Risk Analysis

| Risk | Mitigation |
|---|---|
| Passwords or user data leaked | bcrypt hashing, passwords never returned by the API, secrets only in environment variables, `.env` never committed |
| Someone posts or joins as another user | JWT checked by middleware on every protected route, roles checked on the server not just the page |
| Bad or huge input | Every field is validated with length limits, requests over 10kb are rejected, SQL uses `$1` parameters to stop SQL injection |
| Broken code reaches the live site | GitHub Actions runs every test on pull requests and Render only deploys after checks pass |
| Tests wiping the real database | Integration tests only run with `TEST_DATABASE_URL` and refuse any Render URL |
| Free Render database expires / site sleeps | Schema is in the repo and rebuilds on start, health check shows if the database is down |
| Outdated npm packages (`npm audit` warnings) | Kept on versions that work and planned to update them, instead of `npm audit fix --force` which can break the app |
| Running out of time before the deadline | Stories were ranked, the core ones were built first, and the rest are planned below |

## Known Limitations
- Officers can post announcements, but there is no button yet to make someone an officer.
- The owner can't leave or transfer ownership yet, and clubs can't be edited or deleted.
- The login token is stored in `localStorage` (an httpOnly cookie is planned).
- No password reset or email verification yet.
- Render's free tier slow starts and the free database expires after 30 days.

## Future Improvements
- Events with date, time and location (CH5) and RSVPs with counts (CH6). These were planned for Sprint 2 but I chose to finish announcements, testing and CI/CD first.
- Polls with one vote per member (CH8)
- Owners can make members officers, edit or delete their club and transfer ownership
- Docker and Google Cloud deployment from the original plan
- Email notifications for announcements and events
- Getting the clubs at Centenary University using it and collecting their feedback

## Sprint Progression
Current status:

- [x]
CH1- As a college student, I want to create an account and log in, so that I can join clubs and get their updates. Acceptance criteria: A valid name, email and password creates an account and logs me in. Signing up with an email that already has an account shows an error. Wrong login info shows an error message.

- [x]
CH2- As a student, I want to browse a list of clubs, so that I can see what I can get involved in. Acceptance criteria: The directory shows each club's name and short description. Clicking a club opens its page with its description and member list.

- [x]
CH3- As a student, I want to join or leave a club, so that I only get updates from clubs I care about. Acceptance criteria: Clicking Join adds me to the member list right away. Clicking Leave removes me and I stop seeing that club's updates.

- [x]
CH4- As a club president, I want to create a page for my club, so that my members have one place for communication. Acceptance criteria: I can create a club with a name and description. The creator automatically becomes the club owner. The new club appears in the directory.

- [ ] (Moved to future improvements)
CH5- As a club officer, I want to create events with a date, time, and location, so that members know what's coming up.

- [ ] (Moved to future improvements, needs CH5)
CH6- As a member, I want to RSVP to an event, so that officers know I'm coming.

- [x]
CH7- As a club officer, I want to post announcements, so that every member gets the message even if they miss a text. Acceptance criteria: Announcements appear on the club page, newest first. Only officers (and the owner) can post announcements.

- [ ] (Moved to future improvements)
CH8- As a club officer, I want to run polls, so that I can get members' opinions before finalizing plans.

- [x]
CH9- Write unit and integration tests. Description: Jest tests for the main backend routes and fix any bugs found. Done with 46 tests (33 unit, 13 integration against a real PostgreSQL database) for the routes that were built.

- [x] (Render instead of Google Cloud Run and Docker)
CH10- Set up CI/CD and deploy to Google Cloud Run. Description: GitHub Actions runs tests on every push and deploys the live app. Done with GitHub Actions running the tests on every pull request and push, and Render deploying only after the checks pass.

## AI Tool Usage

I used Copilot inline suggestions at time or the replace feature in vscode from Copilot which will fix a small typo in called features if errors are occuring and the syntax is broken as an assist. I also did 
<table>
<tr>
<td width="25%" valign="top"><strong>Local Test Database (Claude)</strong></td>
<td width="75%">
The integration tests failed with "The server does not support SSL connections".<br>
Claude helped me see that <code>pool.js</code> always used SSL because Render needs it, but a local PostgreSQL doesn't.<br>
I changed it to turn SSL off only when the database URL is <code>localhost</code> and the tests passed.
</td>
</tr>
<tr>
<td width="25%" valign="top"><strong>Render Setup (Claude)</strong></td>
<td width="75%">
Render wasnt running from the correct repository for some reason and the web service defaulted to a $8 a month plan for the project which I was not trying to do and it initialized the other 2 projects I have in render to the same thing and claude talked me through why that happened because I dont want to spend money unless its a personal passion project I can support finnancially as well as laboursly.<br>
I gave the Render GitHub app access to the repo and switched the service to the Free instance and everything was still working just with limits for requests now in a time period for the Render App.
</td>
</tr>
