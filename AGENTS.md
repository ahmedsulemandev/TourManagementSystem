\# MountainMate — Project Instructions for Codex



\## 1. Project Overview



Build a professional, full-stack Tour Management System named \*\*MountainMate\*\*.



The application focuses on discovering and booking tours across Pakistan, including northern mountain destinations.



The developer is working individually. Implement the project incrementally, one module at a time.



\## 2. Technology Stack



\### Frontend

\- React.js

\- Vite

\- Tailwind CSS

\- Axios

\- React Router DOM

\- Lucide React



\### Backend

\- Node.js

\- Express.js

\- MySQL2

\- Nodemon

\- bcryptjs

\- JSON Web Token (JWT)

\- dotenv

\- CORS



\### Database

\- MySQL 8

\- Existing database: `Tourdb\_Final`

\- MySQL Workbench for database management and verification.



\## 3. Existing Project Structure



\- `frontend/` — React application

\- `backend/` — Express application

\- `backend/config/` — Database configuration

\- `backend/routes/` — API routes

\- `backend/controllers/` — Request controllers

\- `backend/middleware/` — Authentication and authorization middleware

\- `frontend/src/services/` — Axios API configuration



Preserve the existing working setup. Improve the folder structure when genuinely necessary, without unnecessary restructuring.



\## 4. Critical Database Rules



The existing `Tourdb\_Final` database is the source of truth.



It contains these 17 tables:



1\. User

2\. Customer

3\. Staff

4\. Guide

5\. GuideLanguage

6\. Hotel

7\. RoomTypePrice

8\. Room

9\. Driver

10\. Vehicle

11\. Destination

12\. Discount

13\. Tour

14\. TourDestination

15\. Booking

16\. Payment

17\. Review



Strict rules:



\- Never create a replacement database.

\- Never drop or recreate existing tables.

\- Never add new tables.

\- Never modify existing columns, data types, primary keys or foreign keys.

\- Never assume a column exists.

\- Inspect the original SQL schema before implementing database queries.

\- Follow the existing relationships and constraints.

\- Use parameterized SQL queries with MySQL2.

\- Do not use an ORM.

\- Do not run destructive SQL scripts automatically.

\- Do not execute database changes without explaining them and obtaining user approval.

\- Keep all existing database data safe.

\- Use the existing database name `Tourdb\_Final`.



Do not introduce indexes, triggers, or unnecessary database objects. Keep views, stored procedures and subqueries limited to the practical requirements of the project.



\## 5. Backend Architecture



Use a clean separation of responsibilities:



\- Routes define API endpoints.

\- Controllers handle request and response logic.

\- Database configuration manages MySQL connections.

\- Middleware handles authentication and role authorization.

\- Use async/await and proper error handling.

\- Keep SQL queries readable and parameterized.

\- Return consistent JSON responses.

\- Validate incoming data before database operations.



Do not place all application logic inside `server.js`.



\## 6. Frontend Architecture



\- Use reusable React components.

\- Use React Router for navigation.

\- Use Axios for backend communication.

\- Keep API calls inside service files.

\- Use Tailwind CSS for styling.

\- Build responsive layouts for desktop, tablet and mobile.

\- Keep components modular and maintainable.

\- Show loading, empty and error states.

\- Use protected routes for authenticated pages.



\## 7. Authentication and Authorization



\- Store password hashes, never plaintext passwords.

\- Use bcryptjs for password hashing and verification.

\- Use JWT for authenticated sessions.

\- Support the existing roles: Admin, Staff and Customer.

\- Enforce role-based permissions on the backend, not just the frontend.

\- Never expose passwords, password hashes or JWT secrets in API responses.

\- Keep secrets in environment variables.



\## 8. Design Direction



The design must look like a professionally designed travel company website, not a generic AI-generated dashboard.



Visual direction:



\- Premium and minimal.

\- Mountain travel and Pakistani tourism identity.

\- Forest green, warm white, stone beige and muted gold.

\- Large, high-quality mountain photography.

\- Elegant typography and generous spacing.

\- Clear visual hierarchy.

\- Consistent buttons, cards, forms and navigation.

\- Responsive layouts.

\- Avoid excessive gradients, unnecessary animations and clutter.



The user will provide visual references and mountain photographs.



Treat supplied references as visual guidance. Reproduce their relevant layout, spacing, colors and design language while keeping MountainMate's own identity.



Do not invent or replace supplied photographs without reason.



\## 9. Development Modules



Implement in this order:



\### Module 1 — Foundation and Authentication

\- Verify existing architecture.

\- Registration and login.

\- Password hashing.

\- JWT authentication.

\- Admin, Staff and Customer roles.

\- Protected frontend and backend routes.



\### Module 2 — Public Website and Tour Discovery

\- Homepage.

\- Navbar and footer.

\- Hero section and mountain photography.

\- Tour catalogue and tour details.

\- Destination browsing.

\- Search and filters.



\### Module 3 — Customer Dashboard and Booking

\- Customer dashboard.

\- Tour booking.

\- Booking history and status.

\- Payment records.

\- Reviews and ratings.

\- Profile management.



\### Module 4 — Admin and Staff Management

\- Dashboard.

\- Tour management.

\- Destination management.

\- Hotel and room management.

\- Guide and language management.

\- Driver and vehicle management.

\- Discount management.

\- Customer, staff and booking management.



\### Module 5 — Reports, Testing and Finalization

\- Reports and statistics.

\- Revenue and booking reports.

\- Necessary database views and procedures.

\- CRUD testing.

\- Integration testing.

\- Security and validation.

\- UI polishing.

\- Deployment preparation.



\## 10. Working Rules for Codex



\- Work only on the module explicitly requested by the user.

\- Do not start the next module automatically.

\- Before coding, inspect the existing files and understand the current implementation.

\- Reuse existing code where possible.

\- Do not unnecessarily rewrite working files.

\- Do not change the database schema.

\- Do not install additional packages without explaining why.

\- Do not remove existing working functionality.

\- Keep frontend and backend integration functional.

\- After each feature, test the relevant API and frontend behavior.

\- Fix errors before moving forward.

\- Keep the project runnable throughout development.

\- Explain important changes in simple language.

\- At the end of each module, summarize files changed, features completed, tests performed and remaining work.

\- Do not commit or push to GitHub without the user's instruction.



\## 11. Existing Environment



Frontend development server: `http://localhost:5173`



Backend server: `http://localhost:5000`



Existing API test endpoint: `/api/test-db`



Existing database connection uses MySQL2 and environment variables.



Never expose `.env` contents. Never commit `.env` files.



\## 12. First Action



Before implementing any feature:



1\. Inspect the entire existing project structure.

2\. Read this AGENTS.md file.

3\. Inspect the existing SQL schema file if available.

4\. Inspect the current backend and frontend implementation.

5\. Identify any missing information or inconsistencies.

6\. Present a concise implementation plan for the requested module.

7\. Wait for the user's approval before making substantial changes.



The objective is to build a complete, maintainable and practical full-stack MountainMate application using the existing database without changing its structure.

