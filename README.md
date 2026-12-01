# StudioSpace Backend

## Live Website URL

Live website: https://b14-a8-cat-harry-frontend.vercel.app/

## Project Overview

StudioSpace Backend is the Express.js and MongoDB API for StudioSpace, a peer-to-peer platform for listing, discovering, and booking creative workspaces. It handles studio listings, booking requests, and their status lifecycle (pending, confirmed, cancelled).

## Technology Stack

- Node.js (ES modules)
- Express.js 5
- MongoDB (native driver)
- cors, dotenv
- jose (JWT verification against the frontend's JWKS endpoint)
- nodemon (development)

## Installation & Setup

```bash
npm install
nodemon index.js
```

Create a `.env` file in the project root before starting the server. The API listens on port `8000` by default (`npm start` runs `node index.js`; `npm run dev` runs `nodemon index.js`).

## Environment Variables

| Variable       | Required | Description                                              |
| -------------- | -------- | -------------------------------------------------------- |
| `MONGODB_URI`  | Yes      | MongoDB connection string                                |
| `CLIENT_URL`   | Yes      | Frontend origin used to fetch the JWKS at `/api/auth/jwks` |
| `PORT`         | No       | API port; defaults to `8000`                             |
| `DB_NAME`      | No       | Database name; defaults to `studiospace`                 |

Never commit `.env` files.
