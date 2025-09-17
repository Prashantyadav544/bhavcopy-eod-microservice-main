const axios = require("axios");
const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");
const csv = require("csv-parser");
const moment = require("moment");

// Exchange configuration for bhavcopy URLs and file patterns
const EXCHANGE_CONFIG = {
  NSE: {
    EQ: {
      base_url: "https://archives.nseindia.com/content/cm",
      filename_pattern: "BhavCopy_NSE_CM_0_0_0_{date}_F_0000.csv.zip",
      date_format: "%Y%m%d",
      file_suffix: "-NSE-EQ",
    },
    FO: {
      base_url: "https://archives.nseindia.com/content/fo",
      filename_pattern: "BhavCopy_NSE_FO_0_0_0_{date}_F_0000.csv.zip",
      date_format: "%Y%m%d",
      file_suffix: "-NSE-FO",
    },
    SME: {
      base_url: "https://archives.nseindia.com/archives/sme/bhavcopy",
      filename_pattern: "sme{date}.csv",
      date_format: "%d%m%y",
      file_suffix: "-NSE-SME",
    },
    INDEX: {
      base_url: "https://archives.nseindia.com/content/indices",
      filename_pattern: "ind_close_all_{date}.csv",
      date_format: "%d%m%Y",
      file_suffix: "-NSE-INDEX",
    },
  },
  BSE: {
    EQ: {
      base_url: "https://www.bseindia.com/download/BhavCopy/Equity",
      filename_pattern: "BhavCopy_BSE_CM_0_0_0_{date}_F_0000.CSV",
      date_format: "%Y%m%d",
      file_suffix: "-BSE-EQ",
    },
    INDEX: {
      base_url: "https://www.bseindia.com/bsedata/Index_Bhavcopy",
      filename_pattern: "INDEXSummary_{date}.csv",
      date_format: "%d%m%Y",
      file_suffix: "-BSE-INDEX",
    },
  },
};

class BhavcopyService {
  constructor() {
    this.dataDir = path.join(__dirname, "../data");
    this.config = EXCHANGE_CONFIG;

    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  /**
   * Convert strftime format to moment.js format
   * @param {string} strftimeFormat - Format in strftime style
   * @returns {string} Format in moment.js style
   */
  convertToMomentFormat(strftimeFormat) {
    const formatMap = {
      "%Y": "YYYY",
      "%y": "YY",
      "%m": "MM",
      "%d": "DD",
      "%B": "MMMM",
      "%b": "MMM",
    };

    return Object.entries(formatMap).reduce(
      (result, [key, value]) => result.replace(key, value),
      strftimeFormat
    );
  }

  /**
   * Parse CSV file to array of objects
   * @param {string} csvFilePath - Path to CSV file
   * @returns {Promise<Array>} Parsed data
   */
  async parseCSV(csvFilePath) {
    const results = [];
    return new Promise((resolve, reject) => {
      fs.createReadStream(csvFilePath)
        .pipe(csv())
        .on("data", (data) => results.push(data))
        .on("end", () => resolve(results))
        .on("error", reject);
    });
  }

  /**
   * Get the previous business day
   * @returns {Date} Previous business day
   */
  getPreviousBusinessDay() {
    const today = moment();
    let previousDay = moment(today).subtract(1, "days");

    while (previousDay.day() === 0 || previousDay.day() === 6) {
      previousDay = previousDay.subtract(1, "days");
    }

    return previousDay.toDate();
  }

  // Fetch data from exchange
  async fetchBhavcopy(exchange, segment, date) {
    try {
       
      // Validate configuration
      if (!this.config[exchange]?.[segment]) {
        throw new Error(`Configuration not found for ${exchange} ${segment}`);
      }

      const segmentConfig = this.config[exchange][segment];
      const momentFormat = this.convertToMomentFormat(
        segmentConfig.date_format
      );
      const dateStr = moment(date).format("YYYYMMDD");
      const formattedDate = moment(date).format(momentFormat);
      const fileSuffix = segmentConfig.file_suffix;

      // Construct URL
      const filename = segmentConfig.filename_pattern.replace(
        "{date}",
        formattedDate
      );
      const url = `${segmentConfig.base_url}/${filename}`;

      console.log(`Fetching ${exchange} ${segment} data from: ${url}`);

      // Download data
      const response = await axios.get(url, { responseType: "arraybuffer" });
      const jsonFilePath = path.join(
        this.dataDir,
        `${dateStr}${fileSuffix}.json`
      );
      let results = [];

      // Process based on file type
      if (filename.toLowerCase().endsWith(".zip")) {
        // Handle ZIP files
        const zipFilePath = path.join(
          this.dataDir,
          `${dateStr}${fileSuffix}.zip`
        );
        fs.writeFileSync(zipFilePath, response.data);

        const zip = new AdmZip(zipFilePath);
        const csvEntry = zip
          .getEntries()
          .find((e) => e.entryName.toLowerCase().endsWith(".csv"));

        if (!csvEntry) {
          throw new Error(
            `CSV file not found in ${exchange} ${segment} zip archive`
          );
        }

        const csvFilePath = path.join(
          this.dataDir,
          `${dateStr}${fileSuffix}.csv`
        );
        fs.writeFileSync(csvFilePath, csvEntry.getData().toString());

        // Parse CSV and save JSON
        results = await this.parseCSV(csvFilePath);
        fs.writeFileSync(jsonFilePath, JSON.stringify(results, null, 2));

        // Clean up temp files
        fs.existsSync(zipFilePath) && fs.unlinkSync(zipFilePath);
        fs.existsSync(csvFilePath) && fs.unlinkSync(csvFilePath);
      } else {
        // Handle direct CSV files
        const csvFilePath = path.join(
          this.dataDir,
          `${dateStr}${fileSuffix}.csv`
        );
        fs.writeFileSync(csvFilePath, response.data);

        // Parse CSV and save JSON
        results = await this.parseCSV(csvFilePath);
        fs.writeFileSync(jsonFilePath, JSON.stringify(results, null, 2));

        // Clean up temp file
        fs.existsSync(csvFilePath) && fs.unlinkSync(csvFilePath);
      }

      console.log(
        `Processed ${results.length} records for ${exchange} ${segment}`
      );
      return results;
    } catch (error) {
      console.error(
        `Error fetching ${exchange} ${segment} data: ${error.message}`
      );
      return [];
    }
  }


  /**
   * Fetch EOD data for specified exchanges, segments and date
   * @param {Array|string} exchanges - List of exchanges to fetch data for (defaults to all)
   * @param {Array|string} segments - List of segments to fetch data for (defaults to all)
   * @param {Date|string} date - Date to fetch data for (defaults to previous business day)
   * @returns {Promise<Object>} Fetched data by exchange and segment
   */
  async fetchEODData(exchanges = null, segments = null, date = null) {
    // Normalize parameters
    const fetchDate = date
      ? typeof date === "string"
        ? new Date(date)
        : date
      : this.getPreviousBusinessDay();
    const fetchExchanges = exchanges
      ? typeof exchanges === "string"
        ? [exchanges]
        : exchanges
      : Object.keys(this.config);

    const results = {};

    // Process each exchange
    for (const exchange of fetchExchanges) {
      results[exchange] = {};

      // Determine segments to fetch
      const segmentsToFetch = segments
        ? typeof segments === "string"
          ? [segments]
          : segments
        : Object.keys(this.config[exchange] || {});

      // Fetch each segment
      for (const segment of segmentsToFetch) {
        if (this.config[exchange]?.[segment]) {
          results[exchange][segment] = await this.fetchBhavcopy(
            exchange,
            segment,
            fetchDate
          );
        } else {
          console.warn(`Configuration not found for ${exchange} ${segment}`);
        }
      }
    }

    return results;
  }
}

module.exports = new BhavcopyService();
