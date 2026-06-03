const tickers = ['ASELS', 'THYAO', 'GARAN'];

async function testFetch() {
  for (const ticker of tickers) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}.IS`;
      console.log(`Fetching: ${url}`);
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      if (!res.ok) {
        console.log(`Error status for ${ticker}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      const meta = data.chart?.result?.[0]?.meta;
      if (meta) {
        console.log(`${ticker}: Price = ${meta.regularMarketPrice}, PrevClose = ${meta.chartPreviousClose}, Currency = ${meta.currency}`);
      } else {
        console.log(`No meta found for ${ticker}`);
      }
    } catch (err) {
      console.error(`Failed to fetch ${ticker}:`, err.message);
    }
  }
}

testFetch();
