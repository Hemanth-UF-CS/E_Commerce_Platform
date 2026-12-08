# E-Commerce Platform

A MERN storefront (MongoDB, Express, React, Node) with a customer shop, an admin dashboard and Razorpay checkout.

## Features

**Storefront** supports product search, a top-rated carousel, reviews, a cart, shipping details and order creation. Existing customers can sign in and view an order. The API also provides order history and password-reset endpoints.

**Admin pages** provide an order list, order details, product forms and profile editing. The API includes separate product, account and delivery management endpoints.

**Checkout:** orders are priced on the server, then paid through Razorpay. An order is only marked paid after the server verifies Razorpay's HMAC signature.

## Security notes

- Auth uses an HTTP-only, `SameSite=Strict` JWT cookie; CORS is limited to `CLIENT_URL` with credentials.
- Order totals are recomputed from the product catalogue, so the client cannot set prices. The Razorpay order amount comes from the stored order.
- Orders can only be read or paid by their owner (admins can read all). Unknown and foreign order ids both return 404.
- Payment confirmation checks the callback signature and fetches the
  payment and its order from Razorpay. The provider receipt must match
  the local order ID. The amount, currency and captured status must also
  match before the database atomically marks the order paid. Configure
  automatic capture in Razorpay. An authorized payment can be confirmed
  after capture. The API sends only the public key ID to the browser.
- Password-reset tokens are signed with a key derived from the user's current password hash: they expire in 15 minutes, work once, and cannot be used as session tokens. The reset request responds the same way for unknown emails.
- Image uploads are admin-only, limited to PNG/JPEG/WebP and 5 MB, and stored under a random server-chosen name.

## Project layout

```
backend/
  controllers/   route handlers (users, products, orders, payment)
  middleware/    auth (protect, admin), validation, error handling
  models/        Mongoose schemas
  routes/        /api/v1/* routers with express-validator rules
  utils/         pricing, Razorpay signature check, JWT cookie
  tests/         node:test unit tests
frontend/        React + Redux Toolkit Query client
```

## Running locally

Requires Node 22 and a MongoDB instance.

```bash
cp .env.example .env          # fill in MONGO_URI, JWT_SECRET, Razorpay and SMTP values
npm ci
npm ci --prefix frontend
npm run data:import           # optional: seed sample products and users
npm start                     # API on port 5000
# In a second terminal
npm start --prefix frontend   # React on port 3000
```

| Script | What it does |
|---|---|
| `npm start` | Start the API |
| `npm start --prefix frontend` | Start the storefront and proxy API calls to port 5000 |
| `npm test` | Backend unit tests |
| `npm test --prefix frontend -- --watchAll=false` | Offline storefront and checkout tests |
| `npm run data:import` / `data:destroy` | Seed or clear sample data |
| `npm run build --prefix frontend` | Build the storefront after npm ci |

The storefront creates unpaid orders. Payment capture and order confirmation use the API. A browser payment widget is a separate integration.

In production (`NODE_ENV=production`) Express also serves `frontend/build`.
