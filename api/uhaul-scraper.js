export default async function handler(req, res) {
  try {
    const { ratesUrl } = req.query;

    if (!ratesUrl) {
      return res.status(400).json({
        error: "Missing required query parameter",
        required: ["ratesUrl"],
        example:
          "https://www.uhaul.com/Reservations/RatesTrucks/?v2&origin=97201&destination=90001&date=2026-09-15"
      });
    }

    if (!ratesUrl.startsWith("https://www.uhaul.com/Reservations/RatesTrucks")) {
      return res.status(400).json({
        error: "ratesUrl must be a U-Haul RatesTrucks URL",
        ratesUrl
      });
    }

    const response = await fetch(ratesUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      }
    });

    if (!response.ok) {
      return res.status(500).json({
        error: "Failed to fetch U-Haul page",
        status: response.status,
        statusText: response.statusText
      });
    }

    const html = await response.text();

    const moneyRegex = /\$[\d,]+\.\d{2}/g;
    const allMatches = html.match(moneyRegex) || [];

    let price = null;
    if (allMatches.length > 0) {
      const numericValues = allMatches.map(m => {
        const n = Number(m.replace(/[^0-9.]/g, ""));
        return isNaN(n) ? 0 : n;
      });

      const maxIndex = numericValues.reduce(
        (idx, val, i, arr) => (val > arr[idx] ? i : idx),
        0
      );

      price = numericValues[maxIndex];
    }

    if (!price) {
      return res.status(500).json({
        error: "Could not find a price in the U-Haul HTML",
        sampleMatches: allMatches.slice(0, 10)
      });
    }

    return res.status(200).json({
      ratesUrl,
      price,
      currency: "USD",
      rawMatches: allMatches.slice(0, 10)
    });
  } catch (err) {
    return res.status(500).json({
      error: "Server error",
      details: err.message
    });
  }
}
