# Watchly

A Next.js web application for tracking and discovering movies and TV shows.

## Running the Project

### Prerequisites

- Node.js installed
- Bun package manager
- A PostgreSQL database (or compatible database)

### Installation

1. Install dependencies:

   ```bash
   bun install
   ```

2. Set up environment variables:

   Create a `.env` file in the root directory and add the required environment variables:

   **Server variables:**
   - `DATABASE_URL` - PostgreSQL database connection string
   - `BETTER_AUTH_URL` - Authentication service URL
   - `BETTER_AUTH_SECRET` - Authentication secret key
   - `GOOGLE_CLIENT_ID` - Google OAuth client ID
   - `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
   - `APPLE_CLIENT_ID` - Apple OAuth client ID
   - `APPLE_CLIENT_SECRET` - Apple OAuth client secret
   - `IMDB_API_KEY` - IMDb API key
   - `IMDB_API_HOST` - IMDb API host
   - `TMDB_API_KEY` - The Movie Database API key
   - `STRIPE_SECRET_KEY` - Stripe secret key
   - `STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
   - `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret
   - `STRIPE_WEBHOOK_PAYMENT_SECRET` - Stripe payment webhook secret

   **Client variables:**
   - `NEXT_PUBLIC_APP_URL` - Public application URL

3. Set up the database:

   Run database migrations:

   ```bash
   bun run db:migrate
   ```

4. Start the development server:

   ```bash
   bun run dev
   ```

   The application will be available at [http://localhost:3000](http://localhost:3000).

## Development Tools

### Biome

This project uses [Biome](https://biomejs.dev/) for code formatting and linting. Biome is a fast, all-in-one tool that replaces ESLint and Prettier.

- **Format code**: Run `bun run format` to automatically format all files according to the Biome configuration
- **Configuration**: Biome settings are defined in `biome.json`
- Biome provides fast formatting and linting with zero configuration needed for most projects

### Database Migrations

This project uses [Drizzle ORM](https://orm.drizzle.team/) for database management.

- **Generate migrations**: Run `bun run db:generate` to generate migration files based on schema changes
- **Run migrations**: Run `bun run db:migrate` to apply migrations to your database

## Mobile App repository

The mobile app repository can be found at [https://github.com/CelyQ/watchly-rn](https://github.com/CelyQ/watchly-rn).

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
