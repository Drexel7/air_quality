const { Pool } = require('pg');
require('dotenv').config();

// Local database
const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'air_quality',
  user: 'postgres',
  password: 'robert',
});

// Railway database
const railwayPool = new Pool({
  connectionString:'postgresql://postgres:TWxlUPgxsUOODIxWAAMzEIhtQTzBdjKl@shinkansen.proxy.rlwy.net:40437/railway',
  ssl: { rejectUnauthorized: false }
});

class RealTimeSync {
  constructor() {
    this.lastSyncId = 0;
    this.syncInterval = 10000; // 10 seconds
  }

  async initialize() {
    try {
      // Get the highest ID from Railway
      const result = await railwayPool.query('SELECT COALESCE(MAX(id), 0) as max_id FROM sensor_readings');
      this.lastSyncId = result.rows[0].max_id;
      console.log(`Starting sync from ID: ${this.lastSyncId}`);
    } catch (error) {
      console.error('Initialization error:', error);
    }
  }

  async syncNewData() {
    try {
      // Get new records from local database
      const newRecords = await localPool.query(
        'SELECT * FROM sensor_readings WHERE id > $1 ORDER BY id',
        [this.lastSyncId]
      );

      if (newRecords.rows.length > 0) {
        console.log(`Syncing ${newRecords.rows.length} new records...`);

        for (const record of newRecords.rows) {
          try {
            await railwayPool.query(
              `INSERT INTO sensor_readings 
               (device_id, location, temperature_c, humidity, aqi, tvoc, eco2, server_timestamp) 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                record.device_id,
                record.location,
                record.temperature_c,
                record.humidity,
                record.aqi,
                record.tvoc,
                record.eco2,
                record.server_timestamp
              ]
            );

            this.lastSyncId = record.id;
          } catch (err) {
            console.error(`Error syncing record ${record.id}:`, err.message);
          }
        }
        
        console.log(`✅ Synced up to ID: ${this.lastSyncId}`);
      } else {
        console.log('No new records to sync');
      }
    } catch (error) {
      console.error('Sync error:', error);
    }
  }

  async start() {
    console.log('🚀 Starting real-time sync service...');
    await this.initialize();
    
    // Initial sync of all historical data
    await this.syncNewData();
    
    // Set up periodic sync every 10 seconds
    setInterval(async () => {
      await this.syncNewData();
    }, this.syncInterval);

    console.log(`📡 Real-time sync active! Checking every ${this.syncInterval/1000} seconds.`);
    console.log('Press Ctrl+C to stop.');
  }
}

const syncService = new RealTimeSync();
syncService.start();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Stopping sync service...');
  await localPool.end();
  await railwayPool.end();
  process.exit(0);
});
