const { Pool, types } = require('pg');
require('dotenv').config();
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ISP-StockManagementSystem',
  password: process.env.DB_PASSWORD || 'admin',
  port: process.env.DB_PORT || 5432,
});

module.exports = pool;