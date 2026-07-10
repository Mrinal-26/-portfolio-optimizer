import { getQuotes } from '../server/stockApi.mjs';

async function test() {
  console.log('Testing Yahoo API...');
  const start = Date.now();
  const quotes = await getQuotes(['AAPL']);
  console.log(quotes);
  console.log(`Took ${Date.now() - start}ms`);
}
test();
