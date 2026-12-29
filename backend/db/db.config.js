import mysql from 'mysql2/promise'; 

const host = process.env.DB_HOST || 'localhost';
const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(host);

const db = mysql.createPool({
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'gpt_clone', 
    // MySQL 8 logins need this without TLS. Safe only when the database is on this machine.
    allowPublicKeyRetrieval: isLocalHost,
    // Only for MAMP on a Mac: set Socket in .env. Leave it unset on Hostinger.
    ...(process.env.Socket && { socketPath: process.env.Socket }),
});

export default db;
