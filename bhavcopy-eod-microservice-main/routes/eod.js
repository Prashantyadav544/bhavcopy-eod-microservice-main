const express = require("express");
const router = express.Router();
const bhavcopyService = require("../services/bhavcopyService");
const moment = require("moment");


// Helper function to validate date
const validateDate = (date) => {
  if (!date) return bhavcopyService.getPreviousBusinessDay();
  const parsedDate = moment(date, "YYYY-MM-DD").toDate();
  if (!moment(parsedDate).isValid()) throw new Error("Invalid date format");
  return parsedDate;
};

// Get data for multiple exchanges and segments
router.get("/data", async (req, res) => {
  try {
    const { date, exchanges = ["NSE", "BSE"], segments = ["EQ"] } = req.query;
    const targetDate = validateDate(date);

    const data = await bhavcopyService.fetchEODData(
      exchanges,
      segments,
      targetDate
    );

    // Calculate summary counts
    const summary = {};
    let totalCount = 0;

    Object.entries(data).forEach(([exchange, segments]) => {
      summary[exchange] = 0;
      Object.values(segments).forEach((records) => {
        const count = records.length;
        summary[exchange] += count;
        totalCount += count;
      });
    });

    summary.total = totalCount;

    res.json({
      date: moment(targetDate).format("YYYY-MM-DD"),
      segments: "EQ",
      summary,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get NSE data
router.get("/nse", async (req, res) => {
  try {
    const { date, segment = "EQ" } = req.query;
    const targetDate = validateDate(date);

    const data = await bhavcopyService.fetchBhavcopy(
      "NSE",
      "EQ",
      targetDate
    );
    res.json({
      date: moment(targetDate).format("YYYY-MM-DD"),
      exchange: "NSE",
      segment: "EQ",
      count: data.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get BSE data
router.get("/bse", async (req, res) => {
  try {
    const { date, segment = "EQ" } = req.query;
    const targetDate = validateDate(date);

    const data = await bhavcopyService.fetchBhavcopy("BSE", "EQ", targetDate);
    res.json({
      date: moment(targetDate).format("YYYY-MM-DD"),
      exchange: "BSE",
      segment: "EQ",
      count: data.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
