# Migration Guide — Adding `HOSTEL` above `BRANCH`

This change adds a new top-level entity, `HOSTEL`, and makes `BRANCH` its
child:

```
HOSTEL (1) ──── (M) BRANCH ──── (M) ROOM ──── (M) BED / TENANT / RENT ...
```

* One `HOSTEL` can have many `BRANCH`es.
* Every `BRANCH` now requires exactly one `HOSTEL` (`branch.hostel_id`,
  `NOT NULL`, foreign key to `hostel.id`).

`spring.jpa.hibernate.ddl-auto=update` is used in this project. Hibernate's
auto-update **can** add a new nullable column to an existing table safely,
but it **cannot** safely add a `NOT NULL` column with a foreign key to a
table (`branch`) that already has rows — there is no value to backfill with.
If your `branch` table already has data, follow the manual steps below
**once**, before (or immediately after) deploying this code.

If you're starting from a brand-new/empty database, you can skip this and
just start the app — `HostelSeeder` will auto-create a "Default Hostel" and
Hibernate will create the `hostel` table and the `branch.hostel_id` NOT NULL
column with no conflicts, since `branch` is empty too.

---

## Step-by-step (existing database with data)

Run these against your MySQL database (`anbarasasnkumar_hostel_management`,
or whatever your `spring.datasource.url` points to).

```sql
-- 1. Create the new hostel table (safe to run even if Hibernate later
--    tries to create it too — Hibernate will just see it already exists)
CREATE TABLE IF NOT EXISTS hostel (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name    VARCHAR(100) NOT NULL UNIQUE,
    address VARCHAR(200),
    phone   VARCHAR(20),
    email   VARCHAR(100)
);

-- 2. Seed a default hostel to "catch" all pre-existing branches
INSERT INTO hostel (name, address) VALUES ('Default Hostel', 'Update this address');

-- 3. Add hostel_id to branch as NULLABLE first (so the ALTER succeeds
--    even though branch already has rows)
ALTER TABLE branch ADD COLUMN hostel_id INT NULL;

-- 4. Backfill every existing branch to point at the default hostel
--    (replace <DEFAULT_HOSTEL_ID> with the id generated in step 2, or use
--    the subquery form below which does it in one shot)
UPDATE branch
SET hostel_id = (SELECT id FROM hostel WHERE name = 'Default Hostel' LIMIT 1)
WHERE hostel_id IS NULL;

-- 5. Now that every row has a value, enforce NOT NULL
ALTER TABLE branch MODIFY COLUMN hostel_id INT NOT NULL;

-- 6. Add the foreign key constraint
ALTER TABLE branch
    ADD CONSTRAINT fk_branch_hostel
    FOREIGN KEY (hostel_id) REFERENCES hostel(id);
```

After this, redeploy the application. Hibernate's `ddl-auto=update` will see
`hostel` and `branch.hostel_id` already match the entity mappings and will
not attempt any further changes to them.

## Step-by-step (fresh / empty database)

Nothing to do — just start the app. `HostelSeeder` creates a "Default
Hostel" automatically on first boot, and since `branch` is empty, Hibernate
can freely add the `NOT NULL` `hostel_id` column.

## Verifying

```sql
SELECT h.name AS hostel, COUNT(b.id) AS branch_count
FROM hostel h
LEFT JOIN branch b ON b.hostel_id = h.id
GROUP BY h.id;
```

## Reassigning branches to a real hostel later

Once real hostels are created via `POST /api/hostels`, you can move a
branch to the correct hostel with:

```sql
UPDATE branch SET hostel_id = <REAL_HOSTEL_ID> WHERE id = <BRANCH_ID>;
```

or via the UI / `PUT /api/units/{id}` with the new `hostelId` field, or
through the app's Branch edit form (now includes a **Hostel** dropdown).
