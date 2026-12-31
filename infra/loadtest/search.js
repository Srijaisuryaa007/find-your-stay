import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 200 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<250"],
    http_req_failed: ["rate<0.01"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

export default function () {
  const cities = ["Chennai", "Bengaluru", "Pune"];
  const city = cities[Math.floor(Math.random() * cities.length)];
  const res = http.get(`${BASE_URL}/api/listings?city=${city}&type=pg&maxRent=15000`);

  check(res, {
    "status is 200": (r) => r.status === 200,
    "has items": (r) => JSON.parse(r.body).items.length > 0,
  });

  sleep(0.5);
}
