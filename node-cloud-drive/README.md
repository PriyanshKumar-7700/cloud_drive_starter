# Cloud Drive

A full-stack cloud file storage application built with Node.js, Express, React, and SQLite.

## Features

- User registration and authentication
- Secure file upload to AWS S3
- File listing, download, and deletion
- JWT-based authentication
- Responsive React frontend

## Tech Stack

### Backend
- Node.js
- Express.js
- SQLite with Sequelize ORM
- AWS SDK for S3
- JWT for authentication
- bcrypt for password hashing

### Frontend
- React
- React Router
- Axios for API calls

## Setup

### Prerequisites
- Node.js (v14 or higher)
- AWS account with S3 bucket
- npm or yarn

### Backend Setup
1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file in the backend directory with the following variables:
   ```
   SECRET_KEY=your_secret_key_here
   PORT=5001
   AWS_ACCESS_KEY=your_aws_access_key
   AWS_SECRET_KEY=your_aws_secret_key
   S3_BUCKET=your_s3_bucket_name
   ```

4. Start the backend server:
   ```
   npm run dev
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Start the React app:
   ```
   npm start
   ```

The application will be available at `http://localhost:3000` for the frontend and `http://localhost:5001` for the backend API.

## API Endpoints

### Authentication
- `POST /api/users/register` - Register a new user
- `POST /api/users/login` - Login user
- `POST /api/users/logout` - Logout user

### Files
- `POST /api/files/upload` - Upload a file
- `GET /api/files` - Get user's files
- `GET /api/files/download/:id` - Download a file
- `DELETE /api/files/:id` - Delete a file

## Database

The application uses SQLite for simplicity. The database file `database.sqlite` will be created automatically when the server starts.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is licensed under the MIT License.