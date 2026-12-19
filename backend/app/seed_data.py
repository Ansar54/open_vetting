"""Hand-written sample tests for the demo workspace.

Each question: (prompt, options, correct_index, explanation, topic).
"""

BACKEND = [
    (
        "A FastAPI endpoint calls `requests.get()` inside an `async def` handler. Under load, "
        "latency climbs for every route. What's the most likely cause?",
        [
            "The event loop is blocked by a synchronous HTTP call",
            "FastAPI limits each route to one request at a time",
            "Pydantic validation is slow for large responses",
            "The GIL prevents async code from running",
        ],
        0,
        "A blocking call inside an async handler stalls the whole event loop; use an async "
        "client or a plain `def` handler.",
        "Python",
    ),
    (
        "You need to apply a function to 10 million rows and keep memory flat. Which is best?",
        [
            "Build a list comprehension, then iterate it",
            "Use a generator expression and stream the results",
            "Load everything into a dict keyed by row id",
            "Call `copy.deepcopy` on each chunk first",
        ],
        1,
        "Generators yield one item at a time instead of materialising the whole list.",
        "Python",
    ),
    (
        "A query filtering `WHERE lower(email) = $1` ignores the index on `email`. The fix?",
        [
            "Add `LIMIT 1` to the query",
            "Run `VACUUM FULL` on the table",
            "Create an expression index on `lower(email)`",
            "Switch the column type to `citext` and drop all indexes",
        ],
        2,
        "An index on `email` can't serve a predicate on `lower(email)`; index the expression.",
        "PostgreSQL",
    ),
    (
        "Two transactions read a balance, both add 50, and both write. One update is lost. "
        "What prevents this with the least contention?",
        [
            "`SELECT ... FOR UPDATE` on the row before changing it",
            "Wrap each statement in its own transaction",
            "Raise `max_connections`",
            "Use `READ UNCOMMITTED` isolation",
        ],
        0,
        "Locking the row serialises the read-modify-write for just that row.",
        "PostgreSQL",
    ),
    (
        "A client retries `POST /payments` after a timeout and the customer is charged twice. "
        "What's the standard fix?",
        [
            "Return 202 instead of 201",
            "Accept an idempotency key and store the first result for it",
            "Make the endpoint a GET so it is safe",
            "Shorten the client timeout",
        ],
        1,
        "Idempotency keys let the server recognise a retry and return the original result.",
        "APIs",
    ),
    (
        "Your list endpoint uses `OFFSET` pagination and gets slow and inconsistent past page 500. "
        "What do you switch to?",
        [
            "Bigger page sizes",
            "Cursor (keyset) pagination on an indexed, unique sort key",
            "Caching every page in Redis forever",
            "Returning all rows and paginating on the client",
        ],
        1,
        "Keyset pagination seeks straight to the cursor and is stable when rows are inserted.",
        "APIs",
    ),
    (
        "Which HTTP status best fits a valid request that conflicts with the resource's current "
        "state, such as reusing a taken username?",
        ["400 Bad Request", "403 Forbidden", "409 Conflict", "500 Internal Server Error"],
        2,
        "409 signals a state conflict the client can resolve.",
        "APIs",
    ),
    (
        "Profiling shows 40% of request time in repeated `SELECT * FROM users WHERE id = ?` calls "
        "inside a loop over orders. What's the best first fix?",
        [
            "Add more application servers",
            "Load the users in one query (join or `IN`) before the loop",
            "Add an index on `orders.created_at`",
            "Increase the connection pool size",
        ],
        1,
        "This is an N+1 query pattern; batch the lookups.",
        "PostgreSQL",
    ),
]

FRONTEND = [
    (
        "A component re-renders on every keystroke in an unrelated input because it receives "
        "`style={{ margin: 8 }}`. Why?",
        [
            "Inline styles are always slow",
            "A new object is created each render, so shallow prop comparison fails",
            "React can't memoise components with style props",
            "The key prop is missing",
        ],
        1,
        "A fresh object literal is a new reference every render, defeating `memo`.",
        "React",
    ),
    (
        "A `useEffect` fetches data whenever `filters` changes, but it runs in an infinite loop. "
        "`filters` is built inside the component body. What's wrong?",
        [
            "Effects can't call fetch",
            "`filters` is a new object every render, so the dependency always changes",
            "The effect is missing a cleanup function",
            "Strict Mode runs effects twice",
        ],
        1,
        "Memoise `filters` or depend on its primitive fields.",
        "React",
    ),
    (
        "Which TypeScript type makes every property of `User` optional, for a PATCH body?",
        ["`Required<User>`", "`Partial<User>`", "`Readonly<User>`", "`Pick<User, never>`"],
        1,
        "`Partial<T>` maps each property to optional.",
        "TypeScript",
    ),
    (
        "You narrow `value: string | number` and TypeScript still errors on `value.toFixed()` "
        "inside `if (typeof value === 'string') return;`. What is most likely?",
        [
            "`toFixed` doesn't exist on numbers",
            "The code after the early return is fine; the error is elsewhere",
            "`value` is reassigned in a callback, so narrowing is lost",
            "TypeScript can't narrow with typeof",
        ],
        2,
        "Narrowing doesn't survive mutation that TypeScript can't track, such as in closures.",
        "TypeScript",
    ),
    (
        "A sticky header disappears under content when scrolling. The content has "
        "`transform: translateZ(0)`. What's going on?",
        [
            "Sticky only works with `display: grid`",
            "The transform creates a new stacking context above the header",
            "Sticky needs `top: auto`",
            "`translateZ` disables scrolling",
        ],
        1,
        "Give the header a higher z-index in the same stacking context.",
        "CSS",
    ),
    (
        "Which layout keeps a card grid at as many 240px-minimum columns as fit, with no media "
        "queries?",
        [
            "`grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))`",
            "`display: flex; flex-wrap: nowrap`",
            "`columns: 240px`",
            "`float: left; width: 240px`",
        ],
        0,
        "auto-fill with minmax creates responsive tracks.",
        "CSS",
    ),
]

DATA = [
    (
        "You need each customer's most recent order. Which is the cleanest in Postgres?",
        [
            "`GROUP BY customer_id` with `MAX(created_at)` and `SELECT *`",
            "`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC)` and keep row 1",
            "`ORDER BY created_at DESC LIMIT 1`",
            "`SELECT DISTINCT customer_id, *`",
        ],
        1,
        "A window function ranks rows per customer without losing the other columns.",
        "SQL",
    ),
    (
        "A LEFT JOIN from customers to orders with `WHERE orders.status = 'paid'` drops customers "
        "with no orders. Why?",
        [
            "LEFT JOIN never keeps unmatched rows",
            "The WHERE filter removes rows where orders.status is NULL",
            "status needs an index",
            "You need FULL OUTER JOIN",
        ],
        1,
        "Move the condition into the ON clause to keep unmatched customers.",
        "SQL",
    ),
    (
        "An A/B test shows p = 0.04 after peeking at results daily and stopping when significant. "
        "What's the problem?",
        [
            "p-values below 0.05 are always valid",
            "Repeated peeking inflates the false-positive rate",
            "The sample is too large",
            "You should use a one-tailed test",
        ],
        1,
        "Optional stopping without correction raises the chance of a false positive.",
        "Statistics",
    ),
    (
        "Average order value is $120 but the median is $45. What does that suggest?",
        [
            "The data is normally distributed",
            "A few very large orders skew the mean upward",
            "There's an error in the median",
            "Most orders are above $120",
        ],
        1,
        "Right skew pulls the mean above the median.",
        "Statistics",
    ),
    (
        "In pandas, `df[df.price > 100]['discount'] = 0` doesn't change `df`. Why?",
        [
            "pandas DataFrames are immutable",
            "Chained indexing may assign to a copy; use `df.loc[df.price > 100, 'discount'] = 0`",
            "`discount` must be cast to float first",
            "Boolean masks don't work on DataFrames",
        ],
        1,
        "Use a single `.loc` call so the assignment targets the original frame.",
        "Python",
    ),
    (
        "Which metric best summarises a classifier on a dataset that is 98% negative?",
        ["Accuracy", "Precision and recall (or PR-AUC)", "Mean squared error", "R²"],
        1,
        "Accuracy is misleading with heavy class imbalance.",
        "Statistics",
    ),
]

DEVOPS = [
    (
        "A Docker image rebuilds all dependencies whenever any source file changes. What's the fix?",
        [
            "Use a bigger base image",
            "Copy the dependency manifest and install before copying the rest of the source",
            "Add `--no-cache` to every build",
            "Run `apt-get clean` at the end",
        ],
        1,
        "Layer ordering lets Docker reuse the cached dependency layer.",
        "Docker",
    ),
    (
        "A pod restarts repeatedly with `OOMKilled`. What should you look at first?",
        [
            "The liveness probe path",
            "The container's memory limit versus its real usage",
            "The number of replicas",
            "The image pull policy",
        ],
        1,
        "OOMKilled means the container exceeded its memory limit.",
        "Kubernetes",
    ),
    (
        "A deployment rollout sends traffic to pods that are still warming up. What prevents it?",
        [
            "A readiness probe",
            "A higher CPU request",
            "A PodDisruptionBudget",
            "A larger node pool",
        ],
        0,
        "Pods only receive Service traffic once their readiness probe passes.",
        "Kubernetes",
    ),
    (
        "A server reports the disk is full, but `du` on `/` shows plenty of space. Likely cause?",
        [
            "The filesystem is read-only",
            "A process still holds deleted files open; check `lsof +L1`",
            "The inode table is corrupted",
            "Swap is using the disk",
        ],
        1,
        "Space from deleted-but-open files isn't freed until the process closes them.",
        "Linux",
    ),
    (
        "What's the safest way to give a container a database password?",
        [
            "Bake it into the image with `ENV`",
            "Mount it from a secret store at runtime",
            "Commit it to a private repo",
            "Pass it as a build argument",
        ],
        1,
        "Secrets in images or build args end up in layers and logs.",
        "Docker",
    ),
    (
        "Which command shows which process is listening on port 8080?",
        ["`ps aux | grep 8080`", "`ss -ltnp 'sport = :8080'`", "`df -h`", "`chmod 8080`"],
        1,
        "`ss -ltnp` lists listening TCP sockets with their processes.",
        "Linux",
    ),
]

TESTS = [
    (
        "Backend Engineer screen",
        "Backend Engineer",
        ["Python", "PostgreSQL", "APIs"],
        "senior",
        25,
        70,
        BACKEND,
        14,
    ),
    (
        "Frontend Engineer screen",
        "Frontend Engineer",
        ["React", "TypeScript", "CSS"],
        "mid",
        20,
        65,
        FRONTEND,
        10,
    ),
    (
        "Data Analyst assessment",
        "Data Analyst",
        ["SQL", "Statistics", "Python"],
        "mid",
        20,
        60,
        DATA,
        8,
    ),
    (
        "Platform / DevOps screen",
        "DevOps Engineer",
        ["Docker", "Kubernetes", "Linux"],
        "mid",
        None,
        70,
        DEVOPS,
        0,
    ),  # draft, no candidates yet
]

FIRST = [
    "Amara",
    "Bilal",
    "Chen",
    "Diego",
    "Elif",
    "Farah",
    "Gabriel",
    "Hana",
    "Ivan",
    "Jae",
    "Kofi",
    "Lena",
    "Mateo",
    "Nadia",
    "Omar",
    "Priya",
    "Quinn",
    "Rosa",
    "Sami",
    "Tomás",
    "Uma",
    "Viktor",
    "Wen",
    "Ximena",
    "Yusuf",
    "Zara",
    "Arjun",
    "Beatriz",
    "Caleb",
    "Dina",
    "Emeka",
    "Freya",
]
LAST = [
    "Okafor",
    "Khan",
    "Wei",
    "Alvarez",
    "Yilmaz",
    "Haddad",
    "Silva",
    "Sato",
    "Petrov",
    "Park",
    "Mensah",
    "Novak",
    "Rossi",
    "Rahman",
    "Farouk",
    "Iyer",
    "Murphy",
    "Costa",
    "Nieminen",
    "García",
    "Shah",
    "Lind",
    "Zhao",
    "Reyes",
    "Aziz",
    "Malik",
    "Nair",
    "Santos",
    "Brooks",
    "Cohen",
    "Eze",
    "Larsen",
]

NOTES = [
    "Strong on the database questions. Worth a technical interview.",
    "Finished quickly with high accuracy. Fast-track?",
    "Missed most API design questions; could be a fit for a more junior role.",
    "Several tab switches during the test. Ask about it in the call.",
    "Good score, but check availability before scheduling.",
    "Spoke with them on the phone. Very clear communicator.",
]
