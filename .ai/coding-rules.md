# Coding Rules & Standards

## 🛠️ Tech Stack Specifics
- **Next.js 15+**: Always use the **App Router**. Favor Server Components (`page.tsx`, `layout.tsx`) for data fetching.
- **React 19**: Use modern hooks; favor `use()` for handling async searchParams or params.
- **NestJS 11**: Use modular architecture. Ensure every service is injected via constructor. Use Fastify as the underlying engine.
- **MongoDB**: Use Mongoose for schemas. Always index fields used in frequent queries (especially in `freelance-ledger` and `social-feed`).
- **Styling**: Vanilla CSS or Tailwind (if requested). Focus on "Rich Aesthetics" as per project-context.

## 📐 Architecture Patterns
- **Atomic Money Flows**: Financial operations (credits, debits, orders) MUST be performed within a **MongoDB Client Session** to ensure atomicity.
- **Real-Time Consistency**: Use **Upstash Redis** for buffering high-concurrency interactions (likes, views) before syncing to MongoDB.
- **Role-Based Access**: Use the `RolesGuard` and `@Roles()` decorator in the backend. Ensure the frontend `Navbar` and `Sidebar` respect user roles.

## 🧪 Testing & Quality
- **Error Handling**: Use custom exceptions in NestJS (e.g., `EscrowBalanceException`).
- **Data Validation**: Use `class-validator` and `ValidationPipe` in the backend.
- **PDF Generation**: Use `jsPDF` + `html-to-image` for frontend-side generation to ensure CSS fidelity.

## ✍️ Documentation
- Maintain `.ai/` folder with updated context.
- Keep `tasks.md` updated as features are completed.
- Every new module should have a corresponding `.md` file in `.ai/modules/`.
