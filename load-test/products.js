// Load test for the public catalogue.
//   k6 run load-test/products.js
//   k6 run -e BASE=http://localhost:8001 load-test/products.js
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE || 'http://localhost:8000';

export const options = {
  stages: [
    { duration: '10s', target: 20 }, // ramp up to 20 users
    { duration: '30s', target: 20 }, // stay
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'], // less than 1% errors
    http_req_duration: ['p(95)<300'], // 95% faster than 300 ms
  },
};

export default function () {
  const list = http.get(`${BASE}/v1/product?limit=10`);
  check(list, { 'list is 200': (r) => r.status === 200 });
  const categories = http.get(`${BASE}/v1/category`);
  check(categories, { 'categories are 200': (r) => r.status === 200 });
}
