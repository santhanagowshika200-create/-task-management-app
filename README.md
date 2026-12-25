# TaskFlow: Task Management Application

## Run
Requires Node.js 22.13 or newer. No API keys or paid services.

    npm install
    npm run build
    npm start

Open http://localhost:3000. The database (`data/tasks.db`) and tables are created automatically from `server/schema.sql`. To change settings, copy `.env.example` to `.env`.

Development: run `npm start` and `npm run dev` in two terminals, then open http://localhost:5173.

## Stack
React, Tailwind CSS, Vite, Express, SQLite (built into Node as `node:sqlite`), bcrypt password hashing, JWT.

## Structure
    server/  app.js (API), index.js (startup), schema.sql (database)
    src/     App.jsx (dashboard), Auth.jsx, TaskForm.jsx, api.js
    test/    api.test.js

## Features
Register, login, logout; protected, per-user tasks; create, view, edit, delete; status, priority, due date and description; statistics; search; status and priority filters; overdue marker; notifications; empty states; responsive sidebar layout.

## Testing
`npm test` checks authentication, CRUD, user isolation, validation and persistence after a restart (uses port 3999 and a temporary database).

Manual check: register, add a task, edit it, change its status, search and filter, delete it, log out, log in. Repeat at phone width using browser developer tools.
