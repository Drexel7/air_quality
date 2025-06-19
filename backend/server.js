const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'air_quality',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'robert',
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to database:', err);
  } else {
    console.log('Connected to PostgreSQL database');
    release();
  }
});

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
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

app.listen(PORT, () => {
  console.log('Server running on port 3000');
});