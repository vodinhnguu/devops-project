require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000
});

// Verify DB connection with retry logic
let retries = 0;
const maxRetries = 10;
const retryInterval = 3000; // 3 seconds

function testConnection() {
    db.getConnection((err, connection) => {
        if (err) {
            retries++;
            if (retries < maxRetries) {
                console.warn(`Failed to connect to database (attempt ${retries}/${maxRetries}):`, err.message);
                console.log(`Retrying in ${retryInterval / 1000}s...`);
                setTimeout(testConnection, retryInterval);
            } else {
                console.error('Failed to connect to database after', maxRetries, 'attempts');
                process.exit(1);
            }
        } else {
            console.log('✓ Connected to MySQL successfully');
            connection.release();
        }
    });
}

testConnection();

// 👉 Health Check
app.get('/health', (req, res) => {
    res.json({ status: "ok" });
});

// 👉 About
app.get('/about', (req, res) => {
    res.json({
        name: "Vo Dinh Nguu",
        studentId: "MSSV: 2251220181",
        class: "Lớp:22CT4 "
    });
});

// 👉 GET users
app.get('/users', (req, res) => {
    db.query("SELECT * FROM users", (err, result) => {
        if (err) return res.status(500).json({ error: err.message || 'Database error' });
        res.json(result);
    });
});

// 👉 POST user
app.post('/users', (req, res) => {
    const { name, student_id, class: userClass } = req.body;
    if (!name || !student_id || !userClass) {
        return res.status(400).json({ error: 'Missing required fields: name, student_id, class' });
    }
    db.query(
        "INSERT INTO users (name, student_id, class) VALUES (?, ?, ?)",
        [name, student_id, userClass],
        (err) => {
            if (err) return res.status(500).json({ error: err.message || 'Failed to add user' });
            res.json({ message: "User added successfully" });
        }
    );
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});