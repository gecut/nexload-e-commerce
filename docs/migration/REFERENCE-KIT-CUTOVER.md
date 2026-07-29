# Reference kit cutover

This repository uses a fresh Payload/PostgreSQL baseline. Production ETL and destructive down migrations are intentionally excluded.

Deployment order:

1. PostgreSQL and the CMS baseline.
2. CMS and its single outbox worker.
3. API.
4. Web.

Rollback recreates the fresh reference database and restores the previous service images. Do not point this migration at a legacy production database.
