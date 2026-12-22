# KALVARAYAN-HILLS-NATURALS

Full-stack e-commerce website for **Kalvarayan Hills Naturals** (*From the Hills, To Your Home*) — natural food products by tribal women producers.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Three.js, GSAP + Lenis
- **Backend:** Express.js REST API
- **Database:** Neon Lakebase Postgres (`@neondatabase/serverless`)

## Getting Started
```bash
npm install
cp .env.example .env
# Add your Neon DATABASE_URL to .env
npm run db:schema
npm run db:seed
npm run dev:all
```

- Frontend: http://localhost:3000
- Products Store: http://localhost:3000/products
- Express API: http://localhost:4000/api/health
- Admin Panel: http://localhost:3000/admin
