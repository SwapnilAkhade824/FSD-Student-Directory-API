# Student Directory REST API

A RESTful Web Service built with **Node.js**, **Express.js**, and **Mongoose (MongoDB)** for managing student directory records, complete with schema validation, centralized error handling, and a ready-to-import Postman collection.

## Folder Structure

```text
Student Directory API/
├── config/
│   └── db.js                    # Mongoose connection and DB health helper
├── controllers/
│   └── studentController.js     # CRUD request handlers for /api/students
├── middleware/
│   └── errorHandler.js          # 404 catch-all & centralized error middleware
├── models/
│   └── Student.js               # Mongoose schema, validation & sparse unique indexes
├── routes/
│   └── studentRoutes.js         # Express router for /api/students
├── tests/
│   └── api.test.js              # Automated integration tests (mongodb-memory-server)
├── .env.example                 # Environment variable template
├── .gitignore                   # Excludes node_modules, .env, SUBMISSION.md, screenshots/
├── app.js                       # Express app, middleware & route mounting
├── package.json
├── postman_collection.json      # Postman Collection v2.1.0
└── server.js                    # App entry point & graceful shutdown
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your MongoDB connection string:
   ```env
   PORT=3000
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/student_directory?retryWrites=true&w=majority
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Run the automated integration test suite:
   ```bash
   npm test
   ```

## API Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Check API & MongoDB connection health | `200`, `503` |
| `POST` | `/api/students` | Create a new student record | `201`, `400`, `409` |
| `GET` | `/api/students` | List all students (optional `?dept=CSE`, `?year=3`) | `200`, `400` |
| `GET` | `/api/students/:id` | Get a single student by MongoDB `_id` | `200`, `400`, `404` |
| `PUT` | `/api/students/:id` | Update a student by `_id` (`runValidators: true`) | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/students/:id` | Delete a student by `_id` | `200`, `400`, `404` |

## Testing with Postman

1. Open Postman and click **Import** -> select `postman_collection.json`.
2. Set the collection variable `baseUrl` to `http://localhost:3000` (or your Render live URL).
3. Run **Create Student** first — its test script automatically saves the created `_id` into `{{studentId}}` for the `GET`, `PUT`, and `DELETE` requests.
4. Run the three **Error** requests to verify `400` validation/CastError and `404` responses.

## Cloud Deployment Checklist (MongoDB Atlas + Render)

1. **MongoDB Atlas:**
   - Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
   - Under **Database Access**, create a database user with read/write permissions.
   - Under **Network Access**, allow access from Render (`0.0.0.0/0` for dynamic Render IPs, or Render's outbound IPs).
   - Copy the SRV connection string (`mongodb+srv://...`) and set the database name (e.g., `/student_directory`).
2. **GitHub Repository:**
   - Push the code to GitHub (confirm `.env`, `SUBMISSION.md`, and `screenshots/` are ignored by `.gitignore`).
3. **Render Web Service:**
   - Create a **New Web Service** on [Render](https://render.com/) connected to your GitHub repo.
   - Set **Build Command:** `npm install`
   - Set **Start Command:** `npm start`
   - Add **Environment Variables:**
     - `MONGODB_URI` = your MongoDB Atlas connection string
     - `NODE_ENV` = `production`
   - Deploy and verify `GET https://<your-app>.onrender.com/health` returns `{"status":"ok","db":"connected"}`.
