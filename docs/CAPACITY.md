# Capacity estimate, load test and backups

## Back-of-the-envelope estimate
The traffic numbers are assumptions. Replace them with real ones.

| Item | Calculation | Result |
|---|---|---|
| Average traffic | 50,000 users/day x 20 requests | 1M requests/day, about 12 req/s |
| Peak (sale day) | average x 10 | about 120 req/s |
| Products | 100,000 x 2 KB | about 200 MB |
| Orders | 5,000/day x 1 KB x 365 | about 1.8 GB/year |

## Load test
    k6 run load-test/products.js

One measured run (one app instance, MongoDB on the same 4-CPU machine, 25 seeded
products, 20 virtual users): about 1,000 req/s, p95 28 ms, 0% errors. Real data,
network distance and logged-in routes will be slower, so measure your own setup.

Conclusion: the estimated peak fits in one instance. Run a second one for
availability.

## Backups
    URI="<connection string>" sh scripts/backup.sh
    URI="<TEST database>" sh scripts/restore.sh backups/<file>

Schedule the backup daily (cron, or Atlas backups), keep a copy off the server,
and test a restore regularly.
