# Database Management Systems — Complete Study Notes

## 1. Relational Model & Keys
A relational database organizes data into relations (tables) made of rows (tuples) and columns (attributes).
- **Super Key:** Any set of attributes that uniquely identifies a tuple in a relation.
- **Candidate Key:** A minimal super key with no redundant attributes.
- **Primary Key:** The chosen candidate key used as the main unique identifier; cannot contain `NULL` values.
- **Foreign Key:** An attribute referencing the primary key of another table to enforce referential integrity.

## 2. Database Normalization
Database normalization reduces data redundancy and prevents **insertion, update, and deletion anomalies** by organizing relations around functional dependencies (`X -> Y`).
- **First Normal Form (1NF):** Every column holds atomic (indivisible) values with no repeating groups or nested lists.
- **Second Normal Form (2NF):** Satisfies 1NF and removes **partial dependencies** where non-key attributes depend on only part of a composite primary key.
- **Third Normal Form (3NF):** Satisfies 2NF and eliminates **transitive dependencies** where non-key attributes depend on other non-key attributes (`A -> B -> C`).
- **Boyce-Codd Normal Form (BCNF):** A stricter form of 3NF where for every non-trivial functional dependency `X -> Y`, `X` must be a superkey.

## 3. SQL Joins & Aggregations
- **INNER JOIN:** Returns rows that have matching key values in both tables.
- **LEFT OUTER JOIN:** Returns all rows from the left table and matched rows from the right table (`NULL` when unmatched).
- **GROUP BY & HAVING:** `WHERE` filters individual rows before aggregation, whereas `HAVING` filters grouped aggregates (`COUNT`, `SUM`, `AVG`, `MAX`, `MIN`) after `GROUP BY`.
- **Window Functions:** Functions such as `ROW_NUMBER()`, `RANK()`, and `LAG()` compute calculations across related rows without collapsing the result set.

## 4. ACID Transactions & Concurrency Control
Transactions execute as reliable logical units of work governed by **ACID** guarantees:
- **Atomicity:** A transaction executes completely or rolls back entirely ("all or nothing").
- **Consistency:** Every committed transaction transforms the database from one valid constraint-satisfying state to another.
- **Isolation:** Concurrent transactions do not observe uncommitted dirty reads, non-repeatable reads, or inconsistent intermediate states.
- **Durability:** Once committed, changes survive crashes and power failures via write-ahead logging (WAL).

Common SQL isolation levels (from weakest to strongest): `READ UNCOMMITTED`, `READ COMMITTED`, `REPEATABLE READ`, and `SERIALIZABLE`.

## 5. Indexing with B+ Trees
A **B+ Tree** index keeps all record pointers inside sorted, sequentially linked leaf nodes. Internal nodes store only separator keys to maximize fan-out and minimize disk I/O.
- Point lookups (`WHERE id = 42`) run in **O(log n)** balanced height.
- Range queries (`WHERE created_at BETWEEN ...`) traverse the linked leaf nodes sequentially without re-climbing the tree.
- Composite indexes follow the **leftmost prefix rule**: an index on `(course_id, status)` accelerates queries filtering by `course_id` alone or `(course_id, status)`, not `status` alone.

## 6. Query Optimization Basics
- Prefer covering indexes and selective predicates to avoid full table scans on large tables.
- Use `EXPLAIN` to inspect join strategies (nested loop, hash join, index lookup) and estimated row counts.
- Watch out for the **N+1 query problem** in ORMs where loading a parent list triggers one extra query per row; mitigate using `JOIN FETCH`, batch fetching, or DTO projections.
