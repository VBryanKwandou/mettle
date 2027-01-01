/**
 * The written theory and build tasks for a Proving Run, written by hand and
 * stored here in full.
 *
 * Every item below has a fixed key. Nothing on this page was produced by a
 * language model, and nothing here is marked by one: a written item is right or
 * wrong against its key, and a build task is right or wrong against its test
 * cases, which run in the candidate's own browser and again on the server. The
 * Adversary still cross-examines a submission, but the score a candidate carries
 * to chain no longer depends on a model being available, cheap, or honest.
 *
 * Picking from the bank is seeded, so the same wallet and start time produce the
 * same paper and a sitting stays reproducible, while two candidates sitting a
 * minute apart do not see the same questions.
 */

export type WrittenItem = {
  id: string;
  prompt: string;
  options: string[];
  /** Index into options. */
  answer: number;
  why: string;
};

export type TestCase = {
  name: string;
  /** Arguments passed to the candidate's function, in order. */
  args: unknown[];
  expected: unknown;
};

export type BuildTask = {
  id: string;
  brief: string;
  /** The function the candidate must define. The runner calls it by this name. */
  entry: string;
  starter: string;
  constraints: string[];
  tests: TestCase[];
  /** Shown only after marking, so a candidate learns what the task was probing. */
  intent: string;
};

type Bank = { written: WrittenItem[]; build: BuildTask[] };

const BANK: Record<string, Bank> = {
  "programming-foundations": {
    written: [
      {
        id: "pf-1",
        prompt:
          "A function mutates an array it was handed and also returns it. A caller keeps using their original variable. What has gone wrong?",
        options: [
          "Nothing: returning the array makes the mutation explicit",
          "The caller's array changed without them asking, so two names now point at one moving value",
          "The function should have returned a boolean instead",
          "Arrays cannot be mutated once passed to a function",
        ],
        answer: 1,
        why: "Returning a mutated argument hides the mutation rather than declaring it. The caller has no way to tell, from the call site, that their own data moved.",
      },
      {
        id: "pf-2",
        prompt:
          "Why does comparing two objects with === return false even when every field matches?",
        options: [
          "Because === compares field order before values",
          "Because === on objects compares identity, not contents",
          "Because one of them is undefined at comparison time",
          "Because objects must be frozen before they compare equal",
        ],
        answer: 1,
        why: "Object comparison is reference identity. Two separately allocated objects are never the same object, whatever they contain.",
      },
      {
        id: "pf-3",
        prompt:
          "A loop reads `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))`. What prints, and why?",
        options: [
          "0 1 2, because each iteration captures its own i",
          "3 3 3, because var has one binding for the whole loop and the callbacks run after it finishes",
          "Nothing, because setTimeout needs a delay argument",
          "0 0 0, because i resets each iteration",
        ],
        answer: 1,
        why: "var is function-scoped, so all three closures share one binding. By the time the callbacks run, that binding holds 3. let would give each iteration its own.",
      },
      {
        id: "pf-4",
        prompt:
          "What is the practical difference between throwing an error and returning an error value?",
        options: [
          "There is none; throw is shorthand",
          "A thrown error unwinds until something catches it, so the call site can stay silent; a returned error forces the caller to look at it",
          "Returned errors cannot carry a message",
          "Thrown errors are always faster",
        ],
        answer: 1,
        why: "The choice is about who is obliged to notice. Throwing moves handling up the stack; returning puts the obligation in the type the caller must read.",
      },
      {
        id: "pf-5",
        prompt:
          "A recursive function on a list of 50,000 items overflows the stack. The logic is correct. What is the honest fix?",
        options: [
          "Increase the stack size in the runtime flags",
          "Rewrite the recursion as a loop, or process in chunks, because depth is the problem and not correctness",
          "Add a try/catch around the recursive call",
          "Memoise the function",
        ],
        answer: 1,
        why: "Correct logic with unbounded depth is still a crash. Iteration or chunking removes the depth; catching the overflow only hides it.",
      },
      {
        id: "pf-6",
        prompt: "Why is `typeof null === 'object'` in JavaScript?",
        options: [
          "Because null is an empty object",
          "Because it is a long-standing bug in the language, kept for compatibility",
          "Because null inherits from Object.prototype",
          "Because typeof always returns 'object' for falsy values",
        ],
        answer: 1,
        why: "It is a historical defect that cannot be fixed without breaking existing code. null is not an object and has no prototype.",
      },
    ],
    build: [
      {
        id: "pf-b1",
        brief:
          "Write `normaliseScores(rows)`. Each row is `{ name, score }`. Return a new array, sorted by score descending then name ascending, with each score clamped into 0..100 and rounded to a whole number. Do not mutate the input.",
        entry: "normaliseScores",
        starter:
          "function normaliseScores(rows) {\n  // return a new array; leave rows untouched\n}\n",
        constraints: [
          "The input array and its objects must be unchanged after the call",
          "Ties on score break on name, A before Z",
        ],
        intent:
          "Sorting with a tie-break and copying rather than mutating are the two places this task can quietly go wrong.",
        tests: [
          {
            name: "clamps and rounds",
            args: [[{ name: "a", score: 120.6 }, { name: "b", score: -4 }]],
            expected: [
              { name: "a", score: 100 },
              { name: "b", score: 0 },
            ],
          },
          {
            name: "ties break on name",
            args: [
              [
                { name: "zoe", score: 50 },
                { name: "ada", score: 50 },
              ],
            ],
            expected: [
              { name: "ada", score: 50 },
              { name: "zoe", score: 50 },
            ],
          },
          {
            name: "orders by score first",
            args: [
              [
                { name: "ada", score: 10 },
                { name: "zoe", score: 90 },
              ],
            ],
            expected: [
              { name: "zoe", score: 90 },
              { name: "ada", score: 10 },
            ],
          },
          { name: "handles an empty list", args: [[]], expected: [] },
        ],
      },
      {
        id: "pf-b2",
        brief:
          "Write `deepGet(obj, path, fallback)`. `path` is a dotted string such as `\"a.b.0.c\"`. Return the value at that path, or `fallback` when any step is missing. A stored `null` or `undefined` at the full path counts as present only if the key exists.",
        entry: "deepGet",
        starter:
          "function deepGet(obj, path, fallback) {\n  // walk the path one segment at a time\n}\n",
        constraints: [
          "Numeric segments index into arrays",
          "A missing intermediate step must not throw",
        ],
        intent:
          "The interesting case is telling a missing key apart from a key holding undefined, which a naive implementation conflates.",
        tests: [
          {
            name: "reads a nested value",
            args: [{ a: { b: [{ c: 7 }] } }, "a.b.0.c", null],
            expected: 7,
          },
          {
            name: "falls back on a missing branch",
            args: [{ a: {} }, "a.b.c", "none"],
            expected: "none",
          },
          {
            name: "does not throw on a null step",
            args: [{ a: null }, "a.b", "none"],
            expected: "none",
          },
          {
            name: "an existing key holding null is present",
            args: [{ a: { b: null } }, "a.b", "none"],
            expected: null,
          },
        ],
      },
    ],
  },

  "algorithms-under-time": {
    written: [
      {
        id: "au-1",
        prompt:
          "Two solutions are O(n log n) and O(n). The O(n) one is slower on every input you have. What is the most likely reason?",
        options: [
          "The complexity analysis is wrong",
          "Constant factors and memory behaviour dominate at your input sizes",
          "O(n) is only faster for sorted input",
          "The O(n log n) one is being cached by the runtime",
        ],
        answer: 1,
        why: "Asymptotics describe growth, not speed at a given n. Cache locality and per-element cost routinely decide which wins in the range you actually run.",
      },
      {
        id: "au-2",
        prompt:
          "You need the k smallest of n items, with k much smaller than n. What is the sensible approach?",
        options: [
          "Sort everything, then slice: O(n log n)",
          "Keep a max-heap of size k while scanning once: O(n log k)",
          "Repeatedly scan for the minimum k times: O(nk)",
          "Binary search the answer",
        ],
        answer: 1,
        why: "A bounded heap pays log k per element instead of sorting the whole input, and the memory is k rather than n.",
      },
      {
        id: "au-3",
        prompt:
          "A hash map lookup is described as O(1). When is that claim misleading in production?",
        options: [
          "Never; hashing is constant by definition",
          "When keys collide badly or the hash is attacker-controlled, degrading towards O(n) per lookup",
          "Only when the map holds fewer than 16 entries",
          "When the keys are strings rather than integers",
        ],
        answer: 1,
        why: "O(1) is amortised and assumes a well-spread hash. Adversarial keys collapsing into one bucket is a real denial-of-service route.",
      },
      {
        id: "au-4",
        prompt:
          "Why does binary search on a linked list fail to deliver its usual benefit?",
        options: [
          "Because linked lists cannot be sorted",
          "Because reaching the midpoint costs O(n), so the halving no longer buys anything",
          "Because comparisons are slower on nodes",
          "Because recursion depth becomes O(n)",
        ],
        answer: 1,
        why: "Binary search depends on random access. Without it, each halving step costs a traversal and the total returns to linear.",
      },
      {
        id: "au-5",
        prompt:
          "You memoise a recursive function and memory use explodes. What is the first thing to check?",
        options: [
          "Whether the recursion is tail-call optimised",
          "Whether the cache key space is far larger than the number of distinct subproblems actually reachable",
          "Whether the function is pure",
          "Whether the base case returns zero",
        ],
        answer: 1,
        why: "Memoisation only pays when subproblems repeat. A key built from too much state caches almost nothing and retains everything.",
      },
      {
        id: "au-6",
        prompt:
          "In a graph with negative edge weights, why does Dijkstra's algorithm give wrong answers?",
        options: [
          "It cannot represent negative numbers",
          "It settles a node permanently on first extraction, which a later negative edge can invalidate",
          "Its priority queue cannot order negative keys",
          "It requires the graph to be acyclic",
        ],
        answer: 1,
        why: "The correctness argument rests on distances never decreasing after a node is finalised. A negative edge breaks exactly that assumption.",
      },
    ],
    build: [
      {
        id: "au-b1",
        brief:
          "Write `kSmallest(nums, k)`. Return the k smallest numbers in ascending order. Do not sort the whole input; scan once keeping at most k candidates.",
        entry: "kSmallest",
        starter:
          "function kSmallest(nums, k) {\n  // keep at most k candidates while scanning\n}\n",
        constraints: [
          "k may exceed the input length",
          "Duplicates count separately",
        ],
        intent:
          "The boundary cases — k larger than n, k of zero, repeated values — are where a bounded-selection implementation usually breaks.",
        tests: [
          { name: "picks the three smallest", args: [[9, 1, 7, 3, 5], 3], expected: [1, 3, 5] },
          { name: "k beyond the length", args: [[4, 2], 5], expected: [2, 4] },
          { name: "k of zero", args: [[4, 2], 0], expected: [] },
          { name: "keeps duplicates", args: [[2, 2, 1], 2], expected: [1, 2] },
        ],
      },
      {
        id: "au-b2",
        brief:
          "Write `hasCycle(edges)`. `edges` is a list of `[from, to]` pairs describing a directed graph. Return true when the graph contains a cycle.",
        entry: "hasCycle",
        starter:
          "function hasCycle(edges) {\n  // a depth-first walk that tracks the current path, not just visited nodes\n}\n",
        constraints: [
          "Nodes are whatever appears in the pairs; there is no separate node list",
          "A self-edge is a cycle",
        ],
        intent:
          "Tracking only 'visited' finds false cycles in a diamond. The current recursion path is what actually matters.",
        tests: [
          { name: "a simple cycle", args: [[["a", "b"], ["b", "a"]]], expected: true },
          { name: "a chain is acyclic", args: [[["a", "b"], ["b", "c"]]], expected: false },
          {
            name: "a diamond is acyclic",
            args: [[["a", "b"], ["a", "c"], ["b", "d"], ["c", "d"]]],
            expected: false,
          },
          { name: "a self-edge", args: [[["a", "a"]]], expected: true },
        ],
      },
    ],
  },

  "production-frontend": {
    written: [
      {
        id: "pw-1",
        prompt:
          "A component calls setState inside an effect that depends on the state it sets. What is the consequence?",
        options: [
          "React batches it away, so nothing happens",
          "The component re-renders in a loop, or at best renders twice per change for no reason",
          "The effect runs only on mount",
          "The state update is silently dropped",
        ],
        answer: 1,
        why: "An effect that writes what it reads schedules another pass. At best it is a wasted render; at worst the render loop never settles.",
      },
      {
        id: "pw-2",
        prompt: "What does a key on a list item actually do?",
        options: [
          "It styles the item uniquely",
          "It tells the reconciler which element in the new tree corresponds to which in the old, so state and DOM nodes follow the right item",
          "It sorts the list",
          "It prevents re-renders of that item",
        ],
        answer: 1,
        why: "Keys are identity across renders. Using the array index makes identity positional, so reordering moves state onto the wrong row.",
      },
      {
        id: "pw-3",
        prompt:
          "A page scores well on Lighthouse but feels slow to real users. Which explanation fits best?",
        options: [
          "Lighthouse is inaccurate",
          "The lab run measures a cold, throttled load; the felt slowness is in interaction latency and long tasks after load",
          "The users have old browsers",
          "The score only covers accessibility",
        ],
        answer: 1,
        why: "Load metrics and responsiveness are different measurements. Blocking work after hydration is invisible to a score that stops at first load.",
      },
      {
        id: "pw-4",
        prompt:
          "Why is an onClick on a div, with no role or tabindex, a defect rather than a style choice?",
        options: [
          "Divs cannot receive click events",
          "It is unreachable by keyboard and unannounced to assistive technology, so part of the audience cannot use the control at all",
          "It breaks CSS specificity",
          "React forbids it",
        ],
        answer: 1,
        why: "A button carries focus, keyboard activation and a role for free. A div with a handler silently drops all three.",
      },
      {
        id: "pw-5",
        prompt:
          "Client state and server state are often conflated. What is the practical difference?",
        options: [
          "Server state is larger",
          "Server state is a cached copy of something owned elsewhere, so it can go stale and needs invalidation; client state is owned by the screen",
          "Client state cannot be persisted",
          "Server state must live in Redux",
        ],
        answer: 1,
        why: "Treating a cache as local state is how stale screens happen. Ownership, not size, decides how it must be managed.",
      },
      {
        id: "pw-6",
        prompt:
          "Which set of states must a screen that fetches data be able to show?",
        options: [
          "Loading and loaded",
          "Empty, loading, partial, error and loaded — and the error must say what to do next",
          "Only loaded; errors belong in logs",
          "Loading, loaded and a spinner overlay",
        ],
        answer: 1,
        why: "Every fetch has more than two outcomes. The states nobody designs are the ones users meet first.",
      },
    ],
    build: [
      {
        id: "pw-b1",
        brief:
          "Write `reconcileKeys(previous, next)`. Both are arrays of `{ id, label }`. Return `{ kept, added, removed, moved }`: ids present in both, ids only in next, ids only in previous, and ids whose position changed between the two lists.",
        entry: "reconcileKeys",
        starter:
          "function reconcileKeys(previous, next) {\n  // compare by id, not by position\n}\n",
        constraints: [
          "Each returned list holds ids, in the order they appear in the list they came from",
          "An id counts as moved only when it is in both lists at different indexes",
        ],
        intent:
          "This is the bookkeeping a reconciler does. Writing it once makes the cost of keying by index obvious.",
        tests: [
          {
            name: "detects an insertion",
            args: [
              [{ id: "a", label: "A" }],
              [
                { id: "b", label: "B" },
                { id: "a", label: "A" },
              ],
            ],
            expected: { kept: ["a"], added: ["b"], removed: [], moved: ["a"] },
          },
          {
            name: "detects a removal",
            args: [
              [
                { id: "a", label: "A" },
                { id: "b", label: "B" },
              ],
              [{ id: "a", label: "A" }],
            ],
            expected: { kept: ["a"], added: [], removed: ["b"], moved: [] },
          },
          {
            name: "an unchanged list moves nothing",
            args: [
              [{ id: "a", label: "A" }],
              [{ id: "a", label: "A" }],
            ],
            expected: { kept: ["a"], added: [], removed: [], moved: [] },
          },
        ],
      },
      {
        id: "pw-b2",
        brief:
          "Write `fetchState({ loading, error, data })` returning one of the strings `\"loading\"`, `\"error\"`, `\"empty\"`, `\"ready\"`. An error outranks loading. An empty array or null data, with no error and not loading, is empty.",
        entry: "fetchState",
        starter:
          "function fetchState({ loading, error, data }) {\n  // decide precedence deliberately\n}\n",
        constraints: [
          "Exactly one string is returned for any input",
          "Data of zero length is empty, not ready",
        ],
        intent:
          "Precedence between error and loading is a real product decision, and most components answer it by accident.",
        tests: [
          {
            name: "error outranks loading",
            args: [{ loading: true, error: new Error("x"), data: null }],
            expected: "error",
          },
          { name: "loading", args: [{ loading: true, error: null, data: null }], expected: "loading" },
          { name: "empty array", args: [{ loading: false, error: null, data: [] }], expected: "empty" },
          { name: "ready", args: [{ loading: false, error: null, data: [1] }], expected: "ready" },
        ],
      },
    ],
  },

  "backend-systems": {
    written: [
      {
        id: "bs-1",
        prompt:
          "A payment endpoint is retried by a flaky client and charges twice. What property was missing?",
        options: [
          "Authentication",
          "Idempotency: the same request key must produce the same single effect however many times it arrives",
          "Rate limiting",
          "A database index",
        ],
        answer: 1,
        why: "Retries are normal, not exceptional. Without a key the server can recognise, at-least-once delivery becomes at-least-once charging.",
      },
      {
        id: "bs-2",
        prompt:
          "Why is a unique constraint in the database stronger than a check-then-insert in application code?",
        options: [
          "It is faster",
          "Two concurrent requests can both pass the check before either inserts; only the constraint holds under concurrency",
          "It produces better error messages",
          "It works without a transaction",
        ],
        answer: 1,
        why: "Check-then-act has a window between the two steps. The constraint is evaluated where the serialisation actually happens.",
      },
      {
        id: "bs-3",
        prompt:
          "A service calls three dependencies in sequence with no timeouts. One hangs. What happens to the service?",
        options: [
          "It returns a 500 immediately",
          "Its request threads or connections accumulate until the whole service stops answering, including calls that need nothing from that dependency",
          "Only that endpoint is affected",
          "The runtime cancels the call after 30 seconds",
        ],
        answer: 1,
        why: "An unbounded wait converts one slow dependency into a full outage. Timeouts exist to keep a failure local.",
      },
      {
        id: "bs-4",
        prompt: "What does a 409 say that a 400 does not?",
        options: [
          "That the server is busy",
          "That the request was well-formed but conflicts with the current state, so the client may retry after reading that state",
          "That authentication failed",
          "That the resource was deleted",
        ],
        answer: 1,
        why: "Status codes tell a client what to do next. Conflating a malformed body with a state conflict costs the caller that signal.",
      },
      {
        id: "bs-5",
        prompt:
          "You add a non-nullable column with no default to a table with live writers. What is the risk?",
        options: [
          "None; migrations are atomic",
          "Running writers that do not yet set the column fail, so the deploy order between schema and code decides whether there is an outage",
          "The table is locked forever",
          "Existing rows are deleted",
        ],
        answer: 1,
        why: "Schema and code are deployed at different moments. A safe change is one that both the old and new code can live with.",
      },
      {
        id: "bs-6",
        prompt:
          "Logs, metrics and traces answer different questions. Which mapping is right?",
        options: [
          "Logs aggregate, metrics narrate, traces alert",
          "Metrics say something is wrong, traces say where in the request it is wrong, logs say what exactly happened at that point",
          "All three are interchangeable with enough retention",
          "Traces are only for databases",
        ],
        answer: 1,
        why: "Reaching for the wrong one wastes the first hour of an incident. The three are a sequence, not alternatives.",
      },
    ],
    build: [
      {
        id: "bs-b1",
        brief:
          "Write `applyIdempotent(store, key, amount)`. `store` is a plain object used as the record of processed keys. On a new key, record it and return `{ applied: true, amount }`. On a key already present, return `{ applied: false, amount }` with the amount from the first call, whatever amount is passed now.",
        entry: "applyIdempotent",
        starter:
          "function applyIdempotent(store, key, amount) {\n  // the first call decides the effect; later calls report it\n}\n",
        constraints: [
          "A replay with a different amount must not change the recorded amount",
          "The store may be mutated; it stands in for durable storage",
        ],
        intent:
          "Replay protection is mostly about what the second call returns. Returning the new amount silently defeats the point.",
        tests: [
          { name: "first call applies", args: [{}, "k1", 500], expected: { applied: true, amount: 500 } },
          {
            name: "replay reports the original",
            args: [{ k1: 500 }, "k1", 900],
            expected: { applied: false, amount: 500 },
          },
          {
            name: "a different key applies",
            args: [{ k1: 500 }, "k2", 20],
            expected: { applied: true, amount: 20 },
          },
        ],
      },
      {
        id: "bs-b2",
        brief:
          "Write `backoffSchedule(attempts, baseMs, capMs)`. Return an array of delays for that many attempts: exponential from baseMs, doubling, never above capMs. Delays are whole milliseconds.",
        entry: "backoffSchedule",
        starter:
          "function backoffSchedule(attempts, baseMs, capMs) {\n  // double until the cap, then hold at the cap\n}\n",
        constraints: [
          "Zero attempts returns an empty array",
          "The cap is inclusive",
        ],
        intent:
          "A retry policy without a cap is a way of scheduling your own outage for later.",
        tests: [
          { name: "doubles from the base", args: [4, 100, 10000], expected: [100, 200, 400, 800] },
          { name: "holds at the cap", args: [4, 100, 250], expected: [100, 200, 250, 250] },
          { name: "no attempts", args: [0, 100, 1000], expected: [] },
        ],
      },
    ],
  },

  "solana-program-engineering": {
    written: [
      {
        id: "sp-1",
        prompt:
          "An instruction reads a config account passed by the caller and trusts its contents. What is the missing check?",
        options: [
          "That the account is rent exempt",
          "That the account is owned by the expected program, and is the address the program expects",
          "That the account is writable",
          "That the account has a non-zero balance",
        ],
        answer: 1,
        why: "Any account can be passed in. Without an owner and address check, a caller supplies their own forged config and the program believes it.",
      },
      {
        id: "sp-2",
        prompt: "What does a program-derived address give you that a keypair does not?",
        options: [
          "A cheaper account",
          "An address with no private key, that only the deriving program can sign for, and that is deterministic from its seeds",
          "Automatic rent exemption",
          "A larger data allocation",
        ],
        answer: 1,
        why: "PDAs are both a signing authority and a lookup scheme. Determinism from seeds is what lets a client find the account without being told.",
      },
      {
        id: "sp-3",
        prompt:
          "Why does Solana require every account an instruction will touch to be declared up front?",
        options: [
          "To keep transactions small",
          "Because the runtime uses that list to schedule non-overlapping transactions in parallel",
          "Because accounts are loaded lazily otherwise",
          "To support versioned transactions",
        ],
        answer: 1,
        why: "The account list is the lock set. Declaring it is what makes parallel execution safe rather than optimistic.",
      },
      {
        id: "sp-4",
        prompt:
          "A program checks `signer.is_signer` but not which key signed. What attack remains?",
        options: [
          "Replay of an old transaction",
          "Any signer at all satisfies the check, so an unrelated wallet authorises an action meant for one specific authority",
          "Compute budget exhaustion",
          "Rent collection on the signer",
        ],
        answer: 1,
        why: "is_signer proves somebody signed, not that the right body signed. Authority checks compare the key to the one stored in state.",
      },
      {
        id: "sp-5",
        prompt:
          "Closing an account by zeroing its lamports, without clearing its data or discriminator, leaves which risk?",
        options: [
          "Higher rent",
          "Revival: the account can be refunded within the same transaction and reused while still carrying its old, now trusted, contents",
          "The account cannot be reopened",
          "The owner changes to the system program",
        ],
        answer: 1,
        why: "Closure is not a single flag. Data has to be cleared and the discriminator invalidated, or the stale state comes back.",
      },
      {
        id: "sp-6",
        prompt:
          "What is the practical consequence of compute units being bounded per instruction?",
        options: [
          "Loops are forbidden",
          "Work that grows with the number of accounts or items must be bounded or paginated, because a large input turns into a failed transaction rather than a slow one",
          "Programs cannot call other programs",
          "Accounts above 10KB cannot be read",
        ],
        answer: 1,
        why: "There is no graceful degradation. An unbounded loop is a correctness problem at the size where it exceeds the budget.",
      },
    ],
    build: [
      {
        id: "sp-b1",
        brief:
          "Write `validateAccounts(accounts, expected)` as a model of an instruction's account checks. `accounts` is a list of `{ address, owner, isSigner, isWritable }`; `expected` is `{ address, owner, isSigner, isWritable }` with any field optionally absent. Return an array of failure strings, in the order `address`, `owner`, `signer`, `writable`, naming only the checks that fail. An absent expectation is not checked.",
        entry: "validateAccounts",
        starter:
          "function validateAccounts(accounts, expected) {\n  // the account is the first in the list; return the checks it fails\n}\n",
        constraints: [
          "Check the first account in the list",
          "An empty result means the account passed every stated expectation",
        ],
        intent:
          "This is the check list a real instruction runs before trusting an account, written out so its omissions are visible.",
        tests: [
          {
            name: "a wrong owner is caught",
            args: [
              [{ address: "A", owner: "WRONG", isSigner: false, isWritable: true }],
              { address: "A", owner: "PROG" },
            ],
            expected: ["owner"],
          },
          {
            name: "several failures keep their order",
            args: [
              [{ address: "B", owner: "WRONG", isSigner: false, isWritable: false }],
              { address: "A", owner: "PROG", isSigner: true, isWritable: true },
            ],
            expected: ["address", "owner", "signer", "writable"],
          },
          {
            name: "an absent expectation is not checked",
            args: [
              [{ address: "A", owner: "PROG", isSigner: false, isWritable: false }],
              { address: "A" },
            ],
            expected: [],
          },
        ],
      },
      {
        id: "sp-b2",
        brief:
          "Write `rentExempt(dataLen, lamports)`. Using 6960 lamports per year per byte of overhead-free storage is wrong; use this model instead: the minimum balance is `(128 + dataLen) * 6960 * 2`. Return `{ minimum, exempt }`.",
        entry: "rentExempt",
        starter:
          "function rentExempt(dataLen, lamports) {\n  // account overhead is 128 bytes\n}\n",
        constraints: [
          "minimum is a whole number of lamports",
          "exempt is true when lamports is at least the minimum",
        ],
        intent:
          "Funding an account by guesswork is how a mint fails at the last step. The arithmetic is small and worth knowing by hand.",
        tests: [
          { name: "zero-length account", args: [0, 0], expected: { minimum: 1781760, exempt: false } },
          {
            name: "exactly the minimum is exempt",
            args: [0, 1781760],
            expected: { minimum: 1781760, exempt: true },
          },
          {
            name: "data length raises the floor",
            args: [100, 5000000],
            expected: { minimum: 3173760, exempt: true },
          },
        ],
      },
    ],
  },

  "engineering-judgement": {
    written: [
      {
        id: "ej-1",
        prompt:
          "A migration must run across 40 million rows during business hours. What is the responsible shape?",
        options: [
          "One transaction, so it either fully happens or does not",
          "Batched and resumable, with the new and old schema both readable by running code",
          "A maintenance window with the service offline",
          "A copy of the table, swapped at the end",
        ],
        answer: 1,
        why: "A single enormous transaction holds locks and cannot be paused. Resumability is what lets you stop when something looks wrong.",
      },
      {
        id: "ej-2",
        prompt:
          "An incident is ongoing and you have found a likely cause. What comes first?",
        options: [
          "Fix the cause",
          "Restore service by the fastest safe route, then fix the cause with the pressure off",
          "Write the postmortem",
          "Notify every stakeholder individually",
        ],
        answer: 1,
        why: "Mitigation and diagnosis are separate jobs. Fixing under pressure is how a second incident gets deployed.",
      },
      {
        id: "ej-3",
        prompt:
          "A teammate's pull request works but duplicates logic that already exists. What is the useful review comment?",
        options: [
          "Reject it as a duplicate",
          "Point at the existing implementation, say what differs, and let them decide whether to reuse or to explain why not",
          "Approve it and refactor later yourself",
          "Ask them to rewrite it in a different style",
        ],
        answer: 1,
        why: "Review is information transfer, not a gate. The author usually knows something about their case that the reviewer does not.",
      },
      {
        id: "ej-4",
        prompt:
          "You inherit a service with no tests and a feature request due in a week. Where do tests go first?",
        options: [
          "Everywhere, before any feature work",
          "Around the behaviour you are about to change, so the change is checkable",
          "Nowhere; ship and add tests later",
          "Only on pure functions",
        ],
        answer: 1,
        why: "Coverage is not the goal. A characterisation test at the seam you are cutting is what makes the edit safe.",
      },
      {
        id: "ej-5",
        prompt:
          "Two designs are proposed and the team cannot agree. The decision is reversible. What follows?",
        options: [
          "Escalate to a manager",
          "Pick one quickly, write down what would make you change your mind, and move",
          "Build both and compare",
          "Defer until more data arrives",
        ],
        answer: 1,
        why: "The cost of deliberation can exceed the cost of being wrong. Reversibility is the variable that decides how long to argue.",
      },
      {
        id: "ej-6",
        prompt:
          "An estimate slips by 100%. What is the most honest account to give?",
        options: [
          "That the work was harder than expected",
          "What specifically was unknown at estimation time, what is known now, and the new estimate with its own unknowns named",
          "That requirements changed",
          "A new estimate with padding applied",
        ],
        answer: 1,
        why: "An estimate is a statement about uncertainty. Reporting the uncertainty is what lets anyone else plan around it.",
      },
    ],
    build: [
      {
        id: "ej-b1",
        brief:
          "Write `triage(incidents)`. Each incident is `{ id, usersAffected, dataLoss, workaround }`. Return ids ordered most urgent first: data loss outranks everything, then no workaround available, then users affected descending, then id ascending.",
        entry: "triage",
        starter:
          "function triage(incidents) {\n  // order by the stated precedence, not by severity labels\n}\n",
        constraints: [
          "The ordering rules apply in the stated order",
          "The input must not be mutated",
        ],
        intent:
          "Writing a priority rule down forces the disagreements about it into the open, which is the actual exercise.",
        tests: [
          {
            name: "data loss comes first",
            args: [
              [
                { id: "a", usersAffected: 10000, dataLoss: false, workaround: true },
                { id: "b", usersAffected: 2, dataLoss: true, workaround: true },
              ],
            ],
            expected: ["b", "a"],
          },
          {
            name: "no workaround outranks reach",
            args: [
              [
                { id: "a", usersAffected: 500, dataLoss: false, workaround: true },
                { id: "b", usersAffected: 50, dataLoss: false, workaround: false },
              ],
            ],
            expected: ["b", "a"],
          },
          {
            name: "ties fall back to id",
            args: [
              [
                { id: "z", usersAffected: 5, dataLoss: false, workaround: true },
                { id: "a", usersAffected: 5, dataLoss: false, workaround: true },
              ],
            ],
            expected: ["a", "z"],
          },
        ],
      },
      {
        id: "ej-b2",
        brief:
          "Write `rolloutPlan(total, steps)`. Return the cumulative percentage of traffic at each step of a rollout: `steps` evenly spaced doublings starting at 1%, never exceeding 100, with the final step always exactly 100.",
        entry: "rolloutPlan",
        starter:
          "function rolloutPlan(total, steps) {\n  // total is the eventual audience; steps is how many stages\n}\n",
        constraints: [
          "One step is [100]",
          "Percentages are whole numbers and strictly increasing",
        ],
        intent:
          "A rollout plan that jumps from 1% to everything is a plan to learn nothing in between.",
        tests: [
          { name: "a single step", args: [1000, 1], expected: [100] },
          { name: "three steps", args: [1000, 3], expected: [1, 2, 100] },
          { name: "five steps", args: [1000, 5], expected: [1, 2, 4, 8, 100] },
        ],
      },
    ],
  },
};

/** A small deterministic generator, so one seed always yields one paper. */
function seededPicker(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return Math.abs(h) / 2147483647;
  };
}

function pick<T>(items: T[], count: number, next: () => number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < count && pool.length) {
    out.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
  }
  return out;
}

export type WrittenCount = 3 | 4 | 5;

/**
 * The paper for one sitting. Keys and test expectations stay on the server; the
 * caller decides what to hand the client.
 */
export function buildPaper(trackSlug: string, seed: string, writtenCount: WrittenCount = 4) {
  const bank = BANK[trackSlug];
  if (!bank) throw new Error(`No question bank for track ${trackSlug}.`);

  const next = seededPicker(seed);
  const written = pick(bank.written, Math.min(writtenCount, bank.written.length), next);
  const build = pick(bank.build, 1, next)[0];

  return { written, build };
}

export function bankSize() {
  return Object.entries(BANK).map(([slug, b]) => ({
    track: slug,
    written: b.written.length,
    build: b.build.length,
    tests: b.build.reduce((n, t) => n + t.tests.length, 0),
  }));
}

export function hasBank(trackSlug: string) {
  return Boolean(BANK[trackSlug]);
}

/** Looks a build task back up at marking time, so the tests come from here and
 * never from anything the client sent. */
export function findBuildTask(trackSlug: string, id: string): BuildTask | null {
  return BANK[trackSlug]?.build.find((t) => t.id === id) ?? null;
}

/** Everything in the bank, for the page that lets anyone audit it. */
export function bankContents() {
  return Object.entries(BANK).map(([slug, b]) => ({ track: slug, ...b }));
}
