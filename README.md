# Hotel Front Office Management Software

This is a full-stack Hotel Front Office Management Software built with Node.js (Express), SQLite, and a plain HTML/CSS/JavaScript frontend.

## Project Structure

```
/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js       # SQLite database setup and schema
│   │   ├── controllers/
│   │   │   └── authController.js # Logic for authentication
│   │   ├── middleware/
│   │   │   └── authMiddleware.js # JWT authentication and role authorization
│   │   ├── routes/
│   │   │   └── authRoutes.js     # API routes for authentication
│   │   └── server.js             # Main Express application
│   ├── .env                      # Environment variables (e.g., JWT_SECRET, PORT)
│   └── package.json              # Backend dependencies
├── public/
│   ├── index.html                # Main HTML file for the frontend
│   ├── css/
│   │   └── style.css             # Global styles
│   └── js/
│       └── main.js               # Main frontend JavaScript logic
├── README.md                     # Project README
├── .gitignore                    # Git ignore rules
```

## Setup and Run Instructions

Follow these steps to get the application running locally:

### 1. Backend Setup

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```
2.  **Install backend dependencies:**
    ```bash
    npm install
    # or yarn install
    ```
3.  **Create a `.env` file:**
    In the `backend/` directory, create a file named `.env` and add the following content:
    ```
    JWT_SECRET=your_super_secret_jwt_key_here
    PORT=3000
    ```
    *Replace `your_super_secret_jwt_key_here` with a strong, random string.*
4.  **Run the backend server:**
    ```bash
    npm start
    # or npm run dev (if you have nodemon installed for auto-restarts)
    ```
    The server will start on `http://localhost:3000` (or the port specified in your `.env` file).
    The SQLite database (`hotel.db`) will be created in the `backend/` directory, and initial data (Admin and Receptionist users, some rooms, and hotel settings) will be seeded automatically.

### 2. Frontend Access

Once the backend server is running, open your web browser and navigate to:

```
http://localhost:3000
```

You should see the login page.

### Default Credentials for Testing:

*   **Admin:**
    *   Username: `admin`
    *   Password: `adminpassword`
*   **Receptionist:**
    *   Username: `receptionist`
    *   Password: `receptionistpassword`

## Next Steps

We have set up the basic structure, database, and authentication endpoints. In the next steps, we will implement the full functionality for each core module.