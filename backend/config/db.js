const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const dialect = process.env.DB_DIALECT || 'sqlite';
let sequelize;

if (dialect === 'mysql') {
  console.log('🔌  Connecting to MySQL database...');
  sequelize = new Sequelize(
    process.env.DB_NAME || 'internship_db_v2',
    process.env.DB_USER || 'root',
    process.env.DB_PASS || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
} else {
  console.log('🔌  Connecting to SQLite database (zero-configuration)...');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '..', 'database.sqlite'),
    logging: false
  });
}

const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log(`✅  Database connection established successfully with [${dialect.toUpperCase()}]`);
  } catch (error) {
    console.error('❌  Unable to connect to the database:', error);
    if (dialect === 'mysql') {
      console.log('🔄  Falling back to SQLite database for safety...');
      sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, '..', 'database.sqlite'),
        logging: false
      });
      await sequelize.authenticate();
      console.log('✅  SQLite fallback database connection established successfully.');
    } else {
      throw error;
    }
  }
};

module.exports = { sequelize, testConnection };
