const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const eodRoutes = require("./routes/eod");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/eod", eodRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    service: "EOD Microservice",
    version: "1.0.0",
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "EOD Data Microservice",
    endpoints: {
      "GET /health": "Health check",
      "GET /api/eod/data":
        "Get combined EOD data with optional exchange and segment filters",
      "GET /api/eod/nse": "Get NSE EOD data with optional segment parameter",
      "GET /api/eod/bse": "Get BSE EOD data with optional segment parameter",
    },
  });
});


// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Something went wrong!",
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Internal server error",
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.originalUrl} not found`,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 EOD Microservice running on port ${PORT}`);
  console.log(`📊 API docs available at http://localhost:${PORT}`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
