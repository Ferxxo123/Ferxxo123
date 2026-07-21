# Barcode Inventory

A small web app for tracking inventory by barcode. Create batches (e.g. a
warehouse, a shipment), then scan barcodes with your phone/webcam camera to
add or remove stock from a batch. Every scan is recorded so you can see a
history of stock movements.

## Stack

- React + TypeScript + Vite, styled with Tailwind CSS v4
- [Supabase](https://supabase.com) for auth (email/password) and the
  Postgres database
- [@zxing/browser](https://github.com/zxing-js/browser) for camera-based
  barcode scanning (works with UPC/EAN, Code 128, QR, and most common
  barcode formats)

## Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (the
   free tier is enough).
2. **Run the schema.** Open the SQL editor in your Supabase project and run
   the contents of [`supabase/schema.sql`](supabase/schema.sql). This creates
   the `batches`, `batch_items`, and `stock_movements` tables, row-level
   security policies (so each user only ever sees their own data), and an
   `adjust_stock` function that atomically adds/removes stock and logs the
   movement.
3. **Copy the environment file** and fill in your project's URL and anon key
   (Project Settings → API in the Supabase dashboard):

   ```bash
   cp .env.example .env
   ```

4. **Install dependencies and run the app:**

   ```bash
   npm install
   npm run dev
   ```

5. Open the app, sign up with an email/password, and you're in. By default
   Supabase requires email confirmation for new accounts — you can disable
   that in Authentication → Providers → Email if you want instant sign-up
   during local testing.

## Using it

- **Batches** — the home page. Create a batch for each group of inventory you
  want to track (a location, a shipment, a product line, etc).
- **Scanning** — open a batch, tap "📷 Scan" to use your camera, or type/paste
  a barcode manually (this also works great with a USB/Bluetooth barcode
  scanner, which just types into the field). Set a quantity, then tap
  **Add stock** or **Remove stock**.
  - Scanning a barcode that isn't in the batch yet and adding stock creates a
    new item (optionally give it a product name).
  - Removing more stock than is on hand is blocked by the database.
- **Items table** shows current quantity per barcode in the batch.
- **Recent activity** shows the last 20 stock movements for the batch.

## Notes on data model

- Each `batch_item` is a `(batch, barcode)` pair with a `quantity`.
- Every add/remove goes through the `adjust_stock` Postgres function, which
  updates the quantity and inserts a `stock_movements` row in a single
  transaction — so concurrent scans (e.g. two people scanning at once) can't
  produce a lost update or negative stock.
- Row-level security scopes every table to `auth.uid()`, so the app supports
  multiple people signing in with their own accounts and inventories without
  seeing each other's data.
