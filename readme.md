
# GraphQL Profile

Build a small profile web app powered by the platform GraphQL API. The app includes authentication (JWT), a profile UI populated from GraphQL queries, and a statistics section with SVG graphs.

## Objectives

- Learn GraphQL by querying the platform endpoint and rendering your own profile data.
- Implement authentication (Basic Auth → JWT) and authorization (JWT → GraphQL access).
- Build a usable UI/UX with a mandatory statistics/graphs section.
- Host the project (GitHub Pages, Netlify, etc.).

## Requirements (what must exist)

### Pages / features

- **Login page**
	- Obtain a JWT from the signin endpoint.
	- Must support login with:
		- `username:password`
		- `email:password`
	- If credentials are invalid, display a clear error message.
- **Profile page**
	- Show **at least 3** information sections (choose any). Examples:
		- Basic user identification
		- XP amount
		- grades
		- audits / audit ratio
		- skills
- **Logout**
	- Clear stored JWT and return to login.
- **Statistics section (mandatory)**
	- Render **at least 2 different** graphs.
	- Graphs **must be SVG** (not canvas).

### GraphQL querying (mandatory)

You must demonstrate all of these query styles in your implementation:

1. **Normal query** (simple selection)
2. **Nested query** (relationship nesting)
3. **Query using arguments** (e.g., `where` filters)

You may combine these styles in the same query.

## Endpoints

- **Signin (JWT)**: `https://learn.reboot01.com/api/auth/signin`
- **GraphQL API**: `https://learn.reboot01.com/api/graphql-engine/v1/graphql`
- **GraphiQL (schema exploration)**: available when logged in on the platform

## Local development (vanilla HTML/CSS/JS)

This project is a static site. You just need a local HTTP server.

### Run locally

From the project folder:

```bash
python3 -m http.server 5173
```

Open:

- `http://localhost:5173/index.html`

## App structure

- `index.html`: login page (Basic Auth → JWT)
- `profile.html`: profile dashboard + SVG charts
- `styles.css`: UI styling
- `js/auth.js`: signin/logout + JWT helpers
- `js/graphql.js`: GraphQL fetch wrapper (Bearer JWT)
- `js/queries.js`: GraphQL queries (normal / nested / arguments+variables)
- `js/charts.js`: SVG line + bar charts
- `js/profile.js`: data loading + rendering

## Authentication flow

1. User submits login credentials.
2. App sends a `POST` request to the signin endpoint using **Basic authentication**.
	 - `Authorization: Basic <base64(username_or_email:password)>`
3. On success, the server returns a **JWT**.
4. Store the JWT (commonly in memory or `localStorage` for simple projects).
5. For all GraphQL requests, add:
	 - `Authorization: Bearer <JWT>`
6. Logout clears the stored token.

## Example requests

### Signin (Basic Auth)

```bash
# username:password
curl -i -X POST "https://learn.reboot01.com/api/auth/signin" \
	-H "Authorization: Basic $(printf 'username:password' | base64)"

# email:password
curl -i -X POST "https://learn.reboot01.com/api/auth/signin" \
	-H "Authorization: Basic $(printf 'email@example.com:password' | base64)"
```

### GraphQL request (Bearer JWT)

```bash
JWT="paste.jwt.here"

curl -s "https://learn.reboot01.com/api/graphql-engine/v1/graphql" \
	-H "Authorization: Bearer ${JWT}" \
	-H "Content-Type: application/json" \
	--data '{"query":"{ user { id login } }"}'
```

## Required GraphQL query examples

### 1) Normal query

```graphql
{
	user {
		id
		login
	}
}
```

### 2) Nested query

```graphql
{
	result {
		id
		grade
		createdAt
		user {
			id
			login
		}
	}
}
```

### 3) Query with arguments (filters)

```graphql
{
	object(where: { id: { _eq: 3323 } }) {
		name
		type
	}
}
```

## Suggested profile sections

Pick at least three. Common choices:

- Identity: `user.login`, `user.id`
- XP totals: sum of `transaction(where: {type: {_eq: "xp"}})` amounts
- XP by project: group/sum by `path` or `objectId`
- PASS/FAIL ratio: compute from `result` and/or `progress` grades
- Audit ratio: compute from audit-related transactions if exposed
- Skills: if available through exposed relations or tables

## Statistics (SVG graphs)

You must build at least **two different** SVG graphs. Examples:

- **Line chart**: XP over time (use `transaction.createdAt` + `amount`)
- **Bar chart**: XP earned by project (aggregate by `path`)
- **Pie/donut**: PASS vs FAIL ratio (from `result.grade`)
- **Gauge / progress bar**: audit ratio

Notes:

- SVG should be generated from real queried data.
- Labels and axes should be readable.
- Interactivity (hover tooltips) and animation are optional.

## Data model (high level)

You will likely query some combination of:

- `user`: basic user info
- `transaction`: XP and other transactions
- `progress` / `result`: grades, progression, pass/fail
- `object`: metadata about exercises/projects

See the platform's database structure documentation and use GraphiQL to explore available fields, relationships, and filters.

## Hosting

You must deploy the app publicly. The project is a static site (no build step required).

### Deploy to GitHub Pages

1. Create a GitHub repository and push all files.
2. Go to **Settings** → **Pages**.
3. Under **Source**, select the `main` branch, root folder `/`.
4. Save. Your site will be live at `https://<username>.github.io/<repo>/`

### Deploy to Netlify

1. Create a free account at [netlify.com](https://netlify.com).
2. Click **Add new site** → **Import an existing project** (or drag & drop your folder).
3. Select your repository or upload the folder.
4. No build command needed (it's static HTML).
5. Click **Deploy**.

Your site will be live instantly at a Netlify URL like `https://your-app.netlify.app`

### Verify deployment

After deploying, test:

- Load the login page
- Sign in with your credentials
- Confirm profile sections (Identity, XP, Results) load
- Verify SVG graphs render (XP over time + Top projects)

## What this project teaches

- GraphQL querying (selection, nesting, filtering)
- GraphiQL schema exploration
- JWT auth (signin → token → authorized requests)
- Basic UI/UX for dashboards
- SVG data visualization

