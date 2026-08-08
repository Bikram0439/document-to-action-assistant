require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const projectRoutes = require("./routes/projectRoutes");
const documentRoutes = require("./routes/documentRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

connectDB();

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/projects", projectRoutes);
app.use("/api/projects", documentRoutes);

// Central error handler (e.g. multer file-type/size errors)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`[server] Listening on http://localhost:${PORT}`));
