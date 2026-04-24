const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const sequelize = require('./config/database');
const userRoutes = require('./routes/users');
const fileRoutes = require('./routes/files');
require('dotenv').config();

console.log('SECRET_KEY loaded:', !!process.env.SECRET_KEY, 'Value:', process.env.SECRET_KEY ? '***' : 'undefined');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(session({
  secret: process.env.SECRET_KEY,
  resave: false,
  saveUninitialized: true
}));

// Uploads static route for local files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);

// Clean up temporary backup tables left behind by failed sync migrations
const cleanBackupTables = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const tables = await queryInterface.showAllTables();
  const backups = tables.filter((table) => typeof table === 'string' && table.endsWith('_backup'));

  for (const backupTable of backups) {
    try {
      await queryInterface.dropTable(backupTable);
      console.log(`Dropped leftover backup table: ${backupTable}`);
    } catch (error) {
      console.warn(`Unable to drop backup table ${backupTable}:`, error.message || error);
    }
  }
};

const startServer = async () => {
  try {
    await cleanBackupTables();
    // Disable foreign key checks for SQLite during sync
    await sequelize.query('PRAGMA foreign_keys = OFF;');
    await sequelize.sync(); // Remove alter: true to prevent infinite loop
    await sequelize.query('PRAGMA foreign_keys = ON;');
    console.log('Database synced');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to sync database:', error);
    process.exit(1);
  }
};

startServer();