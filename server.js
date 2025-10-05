const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2");

const app = express();

// ✅ CORS fix - handle preflight requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://127.0.0.1:5500');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(bodyParser.json());
app.use(express.static("Public"));

// ✅ Database connection with promise wrapper
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "123456",
  database: "conference_app",
});

db.connect((err) => {
  if (err) {
    console.error("❌ MySQL connection failed:", err);
    process.exit(1);
  }
  console.log("✅ MySQL Connected...");
  
  // ✅ Auto-create users table if it doesn't exist
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      fullname VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_login TIMESTAMP NULL DEFAULT NULL
    )
  `;
  
  // ✅ Auto-create conferences table
  const createConferencesTable = `
    CREATE TABLE IF NOT EXISTS conferences (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(12) UNIQUE NOT NULL,
      title VARCHAR(255) NOT NULL,
      host_id INT NOT NULL,
      host_name VARCHAR(255) NOT NULL,
      is_active BOOLEAN DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      started_at TIMESTAMP NULL DEFAULT NULL,
      ended_at TIMESTAMP NULL DEFAULT NULL,
      FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `;
  
  db.query(createUsersTable, (err) => {
    if (err) {
      console.error("❌ Users table creation failed:", err);
    } else {
      console.log("✅ Users table ready");
    }
  });
  
  db.query(createConferencesTable, (err) => {
    if (err) {
      console.error("❌ Conferences table creation failed:", err);
    } else {
      console.log("✅ Conferences table ready");
    }
  });
});

// 🔑 JWT Secret
const SECRET_KEY = "supersecretkey";

// ✅ Test endpoint to verify server is running
app.get("/health", (req, res) => {
  res.json({ status: "Server is running!" });
});

// ====================== REGISTER ======================
app.post("/register", async (req, res) => {
  try {
    const { fullname, email, password } = req.body;

    console.log("📝 Registration attempt:", { fullname, email }); // Debug log

    if (!fullname || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    db.query("SELECT id FROM users WHERE email = ?", [email], async (err, results) => {
      if (err) {
        console.error("MySQL error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
      }

      if (results.length > 0) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)",
        [fullname, email, hashedPassword],
        (err2, result) => {
          if (err2) {
            console.error("Insert error:", err2);
            return res.status(500).json({ message: "Registration failed", error: err2.message });
          }
          console.log("✅ User registered:", email);
          res.json({ message: "User registered successfully!" });
        }
      );
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ====================== CREATE CONFERENCE ======================
app.post("/create-conference", (req, res) => {
  const { title, hostId, hostName } = req.body;

  if (!title || !hostId || !hostName) {
    return res.status(400).json({ message: "Title, host ID, and host name are required" });
  }

  // Generate unique 6-character conference code
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();

  db.query(
    "INSERT INTO conferences (code, title, host_id, host_name, started_at) VALUES (?, ?, ?, ?, NOW())",
    [code, title, hostId, hostName],
    (err, result) => {
      if (err) {
        console.error("Create conference error:", err);
        return res.status(500).json({ message: "Failed to create conference" });
      }

      console.log("✅ Conference created:", code);
      res.json({ 
        message: "Conference created successfully",
        code: code,
        conferenceId: result.insertId
      });
    }
  );
});

// ====================== VERIFY CONFERENCE CODE ======================
app.post("/verify-conference", (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ message: "Conference code required" });
  }

  // Check if conference exists in database
  db.query("SELECT * FROM conferences WHERE code = ? AND is_active = 1", [code], (err, results) => {
    if (err) {
      console.error("Conference verification error:", err);
      return res.status(500).json({ message: "Server error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Invalid or expired conference code" });
    }

    const conference = results[0];
    console.log("✅ Conference verified:", code);
    res.json({ 
      message: "Conference code verified",
      conference: {
        id: conference.id,
        title: conference.title,
        host: conference.host_name
      }
    });
  });
});

// ====================== LOGIN ======================
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  console.log("🔐 Login attempt:", email); // Debug log

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) {
      console.error("Login query error:", err);
      return res.status(500).json({ message: "Server error" });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Update last_login timestamp
    db.query("UPDATE users SET last_login = NOW() WHERE id = ?", [user.id]);

    // Generate token
    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, {
      expiresIn: "1h",
    });

    console.log("✅ Login successful:", email);
    res.json({ message: "Login successful", token });
  });
});

// ====================== GET USER PROFILE ======================
app.get("/user-profile", (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }
  
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    
    db.query("SELECT id, fullname, email, created_at FROM users WHERE id = ?", [decoded.id], (err, results) => {
      if (err) {
        console.error("Profile fetch error:", err);
        return res.status(500).json({ message: "Server error" });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(results[0]);
    });
  } catch (error) {
    console.error("Token verification error:", error);
    res.status(401).json({ message: "Invalid token" });
  }
});

// ====================== START SERVER ======================
const PORT = 5500; // ✅ Changed from 5500 to 3000
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📍 Test health check: http://localhost:${PORT}/health`);
});