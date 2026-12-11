import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import healthRoutes from './routes/health.routes.js'

dotenv.config()

const app = express()

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}))

app.use(express.json())

// Routes
app.use('/api/health', healthRoutes)

// Not Found
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found'
  })
})

// Start Server
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`)
})