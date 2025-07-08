const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ========================== DATABASE CONNECTION ==========================
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('Eroare la conectarea bazei de date:', err);
  } else {
    console.log('Conectat la baza de date PostgreSQL');
    release();
  }
});

// ========================== AUTHENTICATION CONFIGURATION ==========================
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;

const users = [
  {
    id: 1,
    username: 'admin',
    password: '$2b$10$Z122Bsn4p.vLu5a3ed2z1.7HTL4FI6CsVG6695XxEstFaaLA00QYe',
    role: 'admin'
  },
  {
    id: 2,
    username: 'robert',
    password: '$2b$10$8NymQD1IHY/S4N13lAnWeeIF0nCFuVbii9u/m8KDotgfv1biRLvqq',
    role: 'user'
  }
];


// ========================== MIDDLEWARE SETUP ==========================
app.use(cors({
  origin: [
    'http://localhost:3001',
    'http://localhost:3000',
    'http://127.0.0.1:3001',
    'http://192.168.159.69:3001',
    'http://10.2.1.127:3001',
    /^http:\/\/192\.168\.\d+\.\d+:3001$/
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With', 
    'Accept',
    'Cache-Control',        
    'Access-Control-Allow-Headers',
    'Origin'
  ],
  exposedHeaders: ['Content-Type', 'Authorization']
}));


app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin);
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept,Cache-Control,Origin');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(200);
});

app.use((req, res, next) => {
  if (req.method === 'POST' && req.path.includes('/auth/')) {
    req.headers['content-type'] = 'application/json';
  }
  next();
});

app.use(express.json({ 
  limit: '10mb',
  type: ['application/json', 'text/plain'] 
}));

app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Debug middleware
app.use((req, res, next) => {
  if (req.path.includes('/auth/')) {
    console.log(`📡 ${req.method} ${req.path}`);
    console.log('📋 Body:', req.body);
    console.log('📄 Headers:', req.headers);
  }
  next();
});


app.options('*', cors());


app.options('*', cors()); // Enable preflight pentru toate rutele

// Rate limiting pentru login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Maximum 5 login attempts per IP per window
  message: {
    error: 'Prea multe încercări de autentificare. Încearcă din nou în 15 minute.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const generateToken = (userId, username, role) => {
  return jwt.sign(
    { 
      userId, 
      username,
      role,
      iat: Math.floor(Date.now() / 1000)
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      message: 'Nu ești autentificat. Te rog să te loghezi.'
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(403).json({ 
      error: 'Invalid or expired token',
      message: 'Token invalid sau expirat. Te rog să te loghezi din nou.'
    });
  }

  req.user = decoded;
  next();
};


const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin access required',
      message: 'Nu ai permisiuni de administrator.'
    });
  }
  next();
};



// POST /api/auth/login

app.post('/api/auth/login', async (req, res) => {
  try {
    console.log('🔍 LOGIN REQUEST:');
    console.log('Body:', req.body);

    const { username, password } = req.body;
    
    console.log('Username:', username);
    console.log('Password present:', !!password);

    // Input validation
    if (!username || !password) {
      return res.status(400).json({
        error: 'Missing credentials',
        message: 'Username și parola sunt obligatorii.'
      });
    }

    // Find user
    const user = users.find(u => u.username === username);
    console.log('👤 User found:', !!user);
    
    if (!user) {
      console.log('❌ User not found');
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Username sau parolă incorectă.'
      });
    }

    // Verify password with bcrypt
    console.log(' Verifying password with bcrypt...');
    console.log('Stored hash:', user.password);
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    console.log(' Password valid:', isValidPassword);
    
    if (!isValidPassword) {
      console.log(' Invalid password for user:', username);
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Username sau parolă incorectă.'
      });
    }

    const token = generateToken(user.id, user.username, user.role);
    console.log(' Token generated successfully');

    console.log(`✅ User ${username} logged in successfully at ${new Date().toISOString()}`);

    res.json({
      success: true,
      message: 'Autentificare reușită!',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      },
      expiresIn: JWT_EXPIRES_IN
    });

  } catch (error) {
    console.error(' Login error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Eroare de server.',
      details: error.message
    });
  }
});

// POST /api/auth/verify
app.post('/api/auth/verify', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({
      error: 'Token required',
      message: 'Token-ul este necesar pentru verificare.'
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      error: 'Invalid token',
      message: 'Token invalid sau expirat.'
    });
  }

  res.json({
    success: true,
    message: 'Token valid',
    user: {
      id: decoded.userId,
      username: decoded.username,
      role: decoded.role
    }
  });
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      console.log(` User ${decoded.username} logged out at ${new Date().toISOString()}`);
    }
  }

  res.json({
    success: true,
    message: 'Logout reușit!'
  });
});

// GET /api/auth/me
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.userId);
  
  if (!user) {
    return res.status(404).json({
      error: 'User not found',
      message: 'Utilizatorul nu a fost găsit.'
    });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      loginTime: new Date(req.user.iat * 1000).toISOString()
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    auth: 'enabled'
  });
});

app.post('/api/sensor-data', async (req, res) => {
  try {
    const { 
      device_id, 
      location, 
      timestamp,       
      uptime,           
      wifi_rssi,        
      temperature_c, 
      temperature_f,    
      humidity, 
      aqi, 
      tvoc, 
      eco2,
      raw_sensors,      
      latitude,
      longitude,
      altitude,
      satellites,
      gps_valid,
      pm1_0_std,
      pm2_5_std,
      pm10_std,
      pm1_0_env,
      pm2_5_env,
      pm10_env,
      particles_0_3um,
      particles_0_5um,
      particles_1_0um,
      particles_2_5um,
      particles_5_0um,
      particles_10um
    } = req.body;

    if (!device_id) {
      return res.status(400).json({ error: 'device_id este obligatoriu' });
    }

    const query = `
      INSERT INTO sensor_readings 
      (device_id, location, device_timestamp, uptime, wifi_rssi, 
       temperature_c, temperature_f, humidity, aqi, tvoc, eco2, raw_sensors,
       latitude, longitude, altitude, satellites, gps_valid,
       pm1_0_std, pm2_5_std, pm10_std, pm1_0_env, pm2_5_env, pm10_env,
       particles_0_3um, particles_0_5um, particles_1_0um, 
       particles_2_5um, particles_5_0um, particles_10um) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 
              $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29) 
      RETURNING id
    `;
    
    const values = [
      device_id, 
      location, 
      timestamp,        
      uptime,           
      wifi_rssi,        
      temperature_c, 
      temperature_f,    
      humidity, 
      aqi, 
      tvoc, 
      eco2,
      raw_sensors ? JSON.stringify(raw_sensors) : null,
      latitude,
      longitude,
      altitude,
      satellites,
      gps_valid || false,
      pm1_0_std,
      pm2_5_std,
      pm10_std,
      pm1_0_env,
      pm2_5_env,
      pm10_env,
      particles_0_3um,
      particles_0_5um,
      particles_1_0um,
      particles_2_5um,
      particles_5_0um,
      particles_10um
    ];
    
    console.log('Executare query cu valorile:', values);
    
    const result = await pool.query(query, values);
    
    console.log('Date salvate cu succes, ID inregistrare:', result.rows[0].id);
    
    res.status(201).json({
      success: true,
      message: 'Date primite si stocate',
      record_id: result.rows[0].id,
      gps_included: gps_valid,
      pm25_included: pm2_5_std !== null && pm2_5_std !== undefined,
      raw_sensors_included: raw_sensors !== null && raw_sensors !== undefined,
      uptime_included: uptime !== null && uptime !== undefined,          
      wifi_rssi_included: wifi_rssi !== null && wifi_rssi !== undefined  
    });

  } catch (error) {
    console.error('Eroare la salvarea datelor senzori:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Eroare interna server',
      details: error.message 
    });
  }
});



app.get('/api/latest', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT * FROM sensor_readings 
      ORDER BY server_timestamp DESC 
      LIMIT 20
    `;
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Eroare la obtinerea datelor recente:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/air-quality', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT * FROM air_quality_status 
      ORDER BY server_timestamp DESC
    `;
    const result = await pool.query(query);
    res.json({ 
      success: true, 
      air_quality: result.rows, 
      count: result.rows.length 
    });
  } catch (error) {
    console.error('Eroare la obtinerea datelor calitate aer:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/pm25', authenticateToken, async (req, res) => {
  try {
    const { hours = 24 } = req.query;
    
    const query = `
      SELECT 
        device_id,
        location,
        server_timestamp,
        pm1_0_std,
        pm2_5_std,
        pm10_std,
        pm1_0_env,
        pm2_5_env,
        pm10_env,
        particles_0_3um,
        particles_2_5um,
        particles_10um
      FROM sensor_readings 
      WHERE pm2_5_std IS NOT NULL 
        AND server_timestamp > NOW() - INTERVAL '${hours} hours'
      ORDER BY server_timestamp DESC
      LIMIT 100
    `;
    
    const result = await pool.query(query);
    res.json({ 
      success: true, 
      pm25_data: result.rows, 
      count: result.rows.length,
      hours: hours
    });
  } catch (error) {
    console.error('Eroare la obtinerea datelor PM2.5:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/locations', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT * FROM device_locations 
      ORDER BY last_gps_update DESC
    `;
    const result = await pool.query(query);
    res.json({ 
      success: true, 
      locations: result.rows, 
      count: result.rows.length 
    });
  } catch (error) {
    console.error('Eroare la obtinerea locatiilor:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/track/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { hours = 24 } = req.query;
    
    const query = `
      SELECT 
        device_id,
        latitude,
        longitude,
        altitude,
        server_timestamp,
        temperature_c,
        humidity,
        aqi,
        pm2_5_std,
        pm10_std
      FROM sensor_readings 
      WHERE device_id = $1 
        AND gps_valid = TRUE 
        AND server_timestamp > NOW() - INTERVAL '${hours} hours'
      ORDER BY server_timestamp ASC
    `;
    
    const result = await pool.query(query, [deviceId]);
    res.json({ 
      success: true, 
      track: result.rows, 
      count: result.rows.length,
      device_id: deviceId,
      hours: hours
    });
  } catch (error) {
    console.error('Eroare la obtinerea datelor de urmarire:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/devices', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT ON (device_id)
        device_id, 
        location,
        latitude,
        longitude,
        gps_valid,
        temperature_c,     
        humidity,          
        aqi,              
        pm2_5_std,
        pm10_std,
        server_timestamp
      FROM sensor_readings
      WHERE temperature_c IS NOT NULL
      ORDER BY device_id, server_timestamp DESC
    `;
    const result = await pool.query(query);
    
    console.log('Rezultat query dispozitive:', result.rows);
    
    res.json({ success: true, devices: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Eroare la obtinerea dispozitivelor:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/alerts', authenticateToken, async (req, res) => {
  try {
    const { resolved = false } = req.query;
    
    const query = `
      SELECT 
        id,
        device_id,
        alert_type,
        severity,
        message,
        threshold_value,
        actual_value,
        is_resolved,
        created_at
      FROM alerts 
      WHERE is_resolved = $1
      ORDER BY created_at DESC
      LIMIT 50
    `;
    
    const result = await pool.query(query, [resolved === 'true']);
    res.json({ 
      success: true, 
      alerts: result.rows, 
      count: result.rows.length 
    });
  } catch (error) {
    console.error('Eroare la obtinerea alertelor:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});


app.get('/api/last-gps', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT * FROM sensor_readings 
      WHERE gps_valid = true 
        AND latitude IS NOT NULL 
        AND longitude IS NOT NULL
      ORDER BY server_timestamp DESC 
      LIMIT 1
    `;
    const result = await pool.query(query);
    res.json({ 
      success: true, 
      data: result.rows[0] || null,
      found: result.rows.length > 0 
    });
  } catch (error) {
    console.error('Eroare la obtinerea ultimei pozitii GPS:', error);
    res.status(500).json({ error: 'Eroare interna server' });
  }
});

app.get('/api/test-gps', async (req, res) => {
  try {
    // Primul query - caută înregistrări cu GPS valid
    const gpsQuery = `
      SELECT * FROM sensor_readings 
      WHERE gps_valid = true 
        AND latitude IS NOT NULL 
        AND longitude IS NOT NULL
      ORDER BY server_timestamp DESC 
      LIMIT 1
    `;
    const gpsResult = await pool.query(gpsQuery);
    
    // Al doilea query - caută toate înregistrările cu GPS data
    const allGpsQuery = `
      SELECT gps_valid, latitude, longitude, altitude, satellites, server_timestamp 
      FROM sensor_readings 
      WHERE latitude IS NOT NULL 
        AND longitude IS NOT NULL
      ORDER BY server_timestamp DESC 
      LIMIT 5
    `;
    const allGpsResult = await pool.query(allGpsQuery);
    
    res.json({ 
      success: true,
      gps_valid_found: gpsResult.rows.length > 0,
      gps_valid_data: gpsResult.rows[0] || null,
      all_gps_data: allGpsResult.rows,
      total_checks: {
        gps_valid_count: gpsResult.rows.length,
        all_gps_count: allGpsResult.rows.length
      }
    });
  } catch (error) {
    console.error('Eroare la obtinerea datelor GPS:', error);
    res.status(500).json({ 
      error: 'Eroare interna server',
      details: error.message 
    });
  }
});

app.get('/api/admin/users', authenticateToken, requireAdmin, (req, res) => {
  const safeUsers = users.map(user => ({
    id: user.id,
    username: user.username,
    role: user.role
  }));
  
  res.json({
    success: true,
    users: safeUsers,
    count: safeUsers.length
  });
});


const hashPassword = async (plainPassword) => {
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
};

// ========================== SERVER START ==========================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server functioneaza cu autentificare JWT pe toate interfetele:${PORT}`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log('\n Endpoint-uri de autentificare:');
  console.log('  - POST /api/auth/login - Autentificare utilizator');
  console.log('  - POST /api/auth/verify - Verificare token');
  console.log('  - POST /api/auth/logout - Deconectare utilizator');
  console.log('  - GET /api/auth/me - Informatii utilizator curent');
  console.log('\n Endpoint-uri:');
  console.log('  - GET /health - Status server');
  console.log('  - POST /api/sensor-data - Primire date senzori (IoT)');
  console.log('  - GET /api/latest - Ultimele 20 citiri');
  console.log('  - GET /api/pm25 - Date specifice PM2.5');
  console.log('  - GET /api/air-quality - Status general calitate aer');
  console.log('  - GET /api/locations - Locatii GPS dispozitive');
  console.log('  - GET /api/devices - Lista dispozitive active');
  console.log('  - GET /api/alerts - Alerte sistem');
});