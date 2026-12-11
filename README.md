# DogTorCat

**Veterinary Clinic Management System**

A veterinary clinic management system developed as a Software Engineering team project.

## Technologies

### Frontend
- React
- Vite
- Tailwind CSS v4
- React Router
- Lucide React

### Backend
- Node.js
- Express.js
- Prisma ORM
- REST API

### Database
- MySQL 8.4

### Version Control
- Git
- GitHub

## Project Structure

```text
DogTorCat/
├── backend/       # Server and API
├── database/      # Database documentation
├── docs/          # Software Engineering documentation
├── frontend/      # User Interface
├── .gitignore
└── README.md
```

## Prerequisites

Install the following tools before starting:

- Node.js 24.x
- MySQL 8.4
- Git
- Visual Studio Code (recommended)

## Getting Started

### 1. Clone the Repository

```cmd
git clone -b develop https://github.com/SmileCat42/pet-clinic-system.git
cd pet-clinic-system
```

### 2. Create the Database

Open MySQL and create the project database:

```sql
CREATE DATABASE dogtorcat;
```

### 3. Backend Setup

Open a terminal at the project root:

```cmd
cd backend
```

Install dependencies:

```cmd
npm install
```

Create your environment file:

```cmd
copy .env.example .env
```

Open `backend/.env` and configure your database connection:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/dogtorcat"

DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=YOUR_PASSWORD
DATABASE_NAME=dogtorcat
```

Replace `YOUR_PASSWORD` with your own MySQL password.

Start the backend server:

```cmd
npm run dev
```

Backend API:

`http://localhost:5000`

Health check:

`http://localhost:5000/api/health`

### 4. Frontend Setup

Open another terminal at the project root:

```cmd
cd frontend
```

Install dependencies:

```cmd
npm install
```

Start the frontend development server:

```cmd
npm run dev
```

Open the application:

`http://localhost:5173`

## Development Commands

### Frontend

Run these commands inside the `frontend` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production version |
| `npm run lint` | Check code quality using ESLint |
| `npm run preview` | Preview the production build |

### Backend

Run these commands inside the `backend` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the backend with automatic restart |
| `npm start` | Start the backend without watch mode |

## Important Notes

- Keep your `.env` file private. Never commit it to GitHub.
- Use `.env.example` as a template when setting up the project on another computer.
- Do not commit `node_modules`, generated Prisma files, or build output.
- Run the frontend and backend in separate terminals.
- Use the `develop` branch for ongoing development.
- Coordinate database schema changes and migrations with the team before implementing database-dependent features.

## Project Status

This project is currently under development.

Database models, migrations, system modules, features, and documentation will be developed progressively throughout the project.

## Contributors

Software Engineering Team Project