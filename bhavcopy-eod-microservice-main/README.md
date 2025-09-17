# EOD Microservice

A minimalistic microservice for fetching End-of-Day (EOD) data from NSE (National Stock Exchange) and BSE (Bombay Stock Exchange) using their bhavcopy URLs.

## Features

- Fetch EOD data from NSE and BSE exchanges
- Support for multiple market segments (Equity, F&O, Index, SME)
- Automatic CSV extraction from ZIP files
- JSON data conversion and storage
- RESTful API for data access
- Configuration-based approach for easy extension

## Setup

### Prerequisites

- Node.js (v14+)
- npm or yarn

### Installation

```bash
# Clone the repository (if using git)
git clone <repository-url>
cd eod-microservice

# Install dependencies
npm install
```

### Running the Service

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The service runs on port 3000 by default. You can modify this by setting the PORT environment variable.

## API Endpoints

### Base URL

```
http://localhost:3000/api/eod
```

### Available Endpoints

#### Get Combined EOD Data

```
GET /api/eod/data
```

Query parameters:

- `date` - Date in YYYY-MM-DD format (defaults to previous business day)
- `exchanges` - Comma-separated list of exchanges (NSE, BSE)
- `segments` - Comma-separated list of segments (EQ, FO, INDEX, SME)

Example:

```
GET /api/eod/data?date=2023-09-15&exchanges=NSE&segments=EQ
```

#### Get NSE Data

```
GET /api/eod/nse
```

Query parameters:

- `date` - Date in YYYY-MM-DD format (defaults to previous business day)
- `segment` - Segment code (EQ, FO, INDEX, SME)

#### Get BSE Data

```
GET /api/eod/bse
```

Query parameters:

- `date` - Date in YYYY-MM-DD format (defaults to previous business day)
- `segment` - Segment code (EQ, INDEX)

## Data Storage

Processed data is stored in the `data` directory in JSON format. The naming convention is:

```
YYYYMMDD-EXCHANGE-SEGMENT.json
```

For example:

```
20230915-NSE-EQ.json
```

## Configuration

The service uses a configuration-based approach for defining exchange URLs and file patterns. The configuration is defined in `services/bhavcopyService.js`:

```javascript
const EXCHANGE_CONFIG = {
  NSE: {
    EQ: {
      base_url: "https://archives.nseindia.com/content/cm",
      filename_pattern: "BhavCopy_NSE_CM_0_0_0_{date}_F_0000.csv.zip",
      date_format: "%Y%m%d",
      file_suffix: "-NSE-EQ",
    },
    // Other NSE segments...
  },
  BSE: {
    EQ: {
      base_url: "https://www.bseindia.com/download/BhavCopy/Equity",
      filename_pattern: "BhavCopy_BSE_CM_0_0_0_{date}_F_0000.CSV",
      date_format: "%Y%m%d",
      file_suffix: "-BSE-EQ",
    },
    // Other BSE segments...
  },
};
```

## Current State

The service is currently functional with the following capabilities:

- Fetching NSE and BSE data based on configured URLs
- Converting both CSV and ZIP formats to JSON
- Providing API endpoints for data access
- Error handling for failed fetches

Note: API responses depend on the availability and format of the bhavcopy files from the exchanges. Always check the response count to verify data was retrieved successfully.

## License

MIT
