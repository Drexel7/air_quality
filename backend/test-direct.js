const { Pool } = require('pg');

console.log('Starting simple sync test...');

// Local database
const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'air_quality',
  user: 'postgres',
  password: 'robert',
});

// Railway database - Put your actual Railway URL here
const railwayPool = new Pool({
  connectionString: 'postgresql://postgres:YOUR_PASSWORD@shinkansen.proxy.rlwy.net:40437/railway',
  ssl: {
    rejectUnauthorized: false
  }
});

async function testConnections() {
  try {
    console.log('Testing local database...');
    const localResult = await localPool.query('SELECT COUNT(*) FROM sensor_readings');
    console.log(`Local database: ${localResult.rows[0].count} records`);
    
    console.log('Testing Railway database...');
    await railwayPool.query(`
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
    
    const railwayResult = await railwayPool.query('SELECT COUNT(*) FROM sensor_readings');
    console.log(`Railway database: ${railwayResult.rows[0].count} records`);
    
    console.log('Both connections work! Ready for sync.');
    
  } catch (error) {
    console.error('Connection error:', error.message);
  } finally {
    await localPool.end();
    await railwayPool.end();
  }
}

testConnections();
