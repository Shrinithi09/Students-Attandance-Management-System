const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// ✅ Middleware
app.use(cors());
app.use(express.json());

// ✅ MySQL Connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // change if you set password
  database: "attendance_db"
});

db.connect((err) => {
  if (err) {
    console.log("Database connection failed:", err);
  } else {
    console.log("Connected to MySQL");
  }
});

// ✅ Test route
app.get("/", (req, res) => {
  res.send("Server running");
});

// 🔐 LOGIN API
app.post("/login", (req, res) => {
  const { roll_no, password } = req.body;

  console.log("Login attempt:", roll_no, password);

  db.query(
    "SELECT * FROM students WHERE roll_no = ?",
    [roll_no],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send("Error");
      }

      if (result.length === 0) {
        return res.status(401).send("Invalid login");
      }

      if (result[0].password === password) {
        res.json(result[0]);
      } else {
        res.status(401).send("Invalid login");
      }
    }
  );
});

// 📝 MARK ATTENDANCE
app.post("/mark-attendance", (req, res) => {
  const { student_id, status } = req.body;
  const date = new Date().toISOString().split("T")[0];

  db.query(
    "INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)",
    [student_id, date, status],
    (err) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.send("Already marked today");
        }
        console.log(err);
        return res.send("Error marking attendance");
      }

      res.send("Attendance marked successfully");
    }
  );
});

// 📊 REPORT (last 10 days)
app.get("/report", (req, res) => {
  db.query(
    `SELECT s.name, s.roll_no, d.name AS department, a.date, a.status
     FROM attendance a
     JOIN students s ON a.student_id = s.id
     JOIN departments d ON s.department_id = d.id
     WHERE a.date >= CURDATE() - INTERVAL 10 DAY
     ORDER BY a.date DESC`,
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send("Error fetching report");
      }
      res.json(result);
    }
  );
});

// ▶️ Start server
app.listen(5000, () => {
  console.log("Server running on port 5000");
});