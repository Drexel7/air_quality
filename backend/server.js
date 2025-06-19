const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Railway provides DATABASE_URL, fallback to individual vars for local development
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  host: process.env.DATABASE_URL ? undefined : (process.env.DB_HOST || 'localhost'),
  port: process.env.DATABASE_URL ? undefined : (process.env.DB_PORT || 5432),
  database: process.env.DATABASE_URL ? undefined : (process.env.DB_NAME || 'air_quality'),
  user: process.env.DATABASE_URL ? undefined : (process.env.DB_USER || 'postgres'),
  password: process.env.DATABASE_URL ? undefined : (process.env.DB_PASSWORD || 'robert'),
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize database tables
const initDatabase = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sensor_readings (
        id SERIAL PRIMARY KEY,
        device_id VARCHAR(255) NOT NULL,
        location VARCHAR(255),
        temperature_c FLOAT,
        humidity FLOAT,
        aqi INTEGER,
        tvoc INTEGER,
        eco2 INTEGER,
        server_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Database tables initialized successfully');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
};

pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to database:', err);
  } else {
    console.log('Connected to PostgreSQL database');
    release();
    // Initialize database after connection
    initDatabase();
  }
});

// CORS configuration for production
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? [process.env.FRONTEND_URL, /\.vercel\.app$/] 
    : ['http://localhost:3000', 'http://localhost:3001']
}));

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

app.post('/api/sensor-data', async (req, res) => {
  try {
    const { device_id, location, temperature_c, humidity, aqi, tvoc, eco2 } = req.body;

    if (!device_id) {
      return res.status(400).json({ error: 'device_id is required' });
    }

    const query = 'INSERT INTO sensor_readings (device_id, location, temperature_c, humidity, aqi, tvoc, eco2) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id';
    const values = [device_id, location, temperature_c, humidity, aqi, tvoc, eco2];
    
    console.log('Executing query with values:', values);
    
    const result = await pool.query(query, values);
    
    console.log('Data saved successfully, record ID:', result.rows[0].id);
    
    res.status(201).json({
      success: true,
      message: 'Data received and stored',
      record_id: result.rows[0].id
    });

  } catch (error) {
    console.error('Error saving sensor data:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error',
      details: error.message 
    });
  }
});

app.get('/api/latest', async (req, res) => {
  try {
    const query = 'SELECT * FROM sensor_readings ORDER BY server_timestamp DESC LIMIT 10';
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Error fetching latest data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/devices', async (req, res) => {
  try {
    const query = 'SELECT DISTINCT device_id, location FROM sensor_readings';
    const result = await pool.query(query);
    res.json({ success: true, devices: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Error fetching devices:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add a test endpoint to add sample data
app.post('/api/test-data', async (req, res) => {
  try {
    const sampleData = {
      device_id: 'TEST_DEVICE_001',
      location: 'Railway Test',
      temperature_c: 22.5,
      humidity: 45,
      aqi: 2,
      tvoc: 150,
      eco2: 450
    };

    const query = 'INSERT INTO sensor_readings (device_id, location, temperature_c, humidity, aqi, tvoc, eco2) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *';
    const values = [sampleData.device_id, sampleData.location, sampleData.temperature_c, sampleData.humidity, sampleData.aqi, sampleData.tvoc, sampleData.eco2];
    
    const result = await pool.query(query, values);
    
    res.status(201).json({
      success: true,
      message: 'Test data added successfully',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error adding test data:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error',
      details: error.message 
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`Database: ${process.env.DATABASE_URL ? 'Railway PostgreSQL' : 'Local PostgreSQL'}`);
});