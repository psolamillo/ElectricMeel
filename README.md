<p align="center">
  <img src="client/src/assets/electricmeel-logo-alt.png" alt="ElectricMeel logo" width="180">
</p>

# ElectricMeel

ElectricMeel is a full-stack recipe discovery application built with React, Express, MongoDB, and TheMealDB API. Users can search for recipes, view complete recipe details, create an account, and save favourite meals.

## Demo


**Demo video:**  - Coming soon

## Current state

The project currently includes:

- A React client with a branded layout, header, footer, and home page.
- Recipe search by name or ingredient.
- Recipe result cards with images and accessible favourite controls.
- A recipe details dialog showing:
  - Recipe image
  - Category and cuisine
  - Ingredients and measurements
  - Instructions
- Account signup, login, logout, and authenticated user state.
- Persistent user favourites stored in MongoDB.
- An Express backend that proxies selected TheMealDB endpoints.
- Cookie-based authentication using JSON Web Tokens.
- Password hashing with bcrypt.
- Docker Compose configuration for a local MongoDB database.
- API tests for authentication, request validation, MealDB proxy behavior, and favourites updates.
- An optional integration-style persistence test that runs against a dedicated MongoDB test database.

The application is currently focused on the core recipe search and favourites workflow. It does not yet include production deployment configuration, client-side routing beyond the home page, automated React component tests, or user account management beyond authentication.

## Tech stack

### Client

- React
- React Router
- Vite
- Plain CSS

### Server

- Node.js
- Express
- Mongoose
- MongoDB
- JSON Web Tokens
- bcrypt
- express-validator

### Infrastructure

- Docker Compose
- TheMealDB API

## Prerequisites

- Node.js and npm
- Docker Desktop or another Docker environment
- Git

## Environment variables

Create `server/.env` with the following values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/electricmeel
JWT_SECRET=place your secret here
PORT=3000
CLIENT_URL=http://localhost:5173
```

`JWT_SECRET` is required. The server exits during startup if it is missing.

`PORT` and `CLIENT_URL` are optional and default to `3000` and `http://localhost:5173` respectively.

## Installation

Install dependencies for both applications:

```bash
cd server
npm install

cd ../client
npm install
```

## Running locally

Start MongoDB:

```bash
cd server
npm run infra:start
```

Start the backend in one terminal:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the Vite URL shown in the terminal, usually:

```text
http://localhost:5173
```

To stop MongoDB:

```bash
cd server
npm run infra:stop
```

MongoDB data is retained in the Docker Compose named volume.
