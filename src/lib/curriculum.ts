/**
 * The curriculum is the funnel, not the product. It exists so that a candidate
 * arrives at a Proving Run with something in their head. Every module ends in a
 * run; nothing here awards a credential on its own.
 */

export type Rung = "Foundation" | "Working" | "Professional" | "Senior";

export type Lesson = {
  id: string;
  title: string;
  kind: "concept" | "drill" | "teardown";
  minutes: number;
  /** What the candidate should be able to do afterwards, stated as a behaviour. */
  outcome: string;
};

export type Module = {
  id: string;
  title: string;
  rung: Rung;
  premise: string;
  lessons: Lesson[];
  /** Skills the module's Proving Run will actually interrogate. */
  probes: string[];
};

export type Track = {
  slug: string;
  title: string;
  tagline: string;
  discipline: string;
  hours: number;
  runMinutes: number;
  /** Share of candidates who clear the terminal run on the first attempt. */
  firstPassRate: number;
  premise: string;
  modules: Module[];
};

const L = (
  id: string,
  title: string,
  kind: Lesson["kind"],
  minutes: number,
  outcome: string,
): Lesson => ({ id, title, kind, minutes, outcome });

export const TRACKS: Track[] = [
  {
    slug: "programming-foundations",
    title: "Programming foundations",
    tagline: "From nothing to a program you can reason about",
    discipline: "Fundamentals",
    hours: 74,
    runMinutes: 60,
    firstPassRate: 0.41,
    premise:
      "Most people who say they cannot code have never been shown what a variable actually is — a labelled box in memory, nothing more. This track refuses metaphors that break later.",
    modules: [
      {
        id: "pf-1",
        title: "State and the machine",
        rung: "Foundation",
        premise:
          "A program is memory changing over time. Everything after this is bookkeeping on that idea.",
        probes: ["mutation vs rebinding", "reference semantics", "scope resolution"],
        lessons: [
          L("pf-1-1", "What memory actually holds", "concept", 22, "Predict what a variable points at after reassignment"),
          L("pf-1-2", "Rebinding is not mutation", "concept", 26, "Explain why two names can disagree about one list"),
          L("pf-1-3", "Scope, shadowing, closures", "concept", 34, "Trace which binding a name resolves to at any line"),
          L("pf-1-4", "Twelve traces, no running the code", "drill", 45, "Predict output without an interpreter"),
        ],
      },
      {
        id: "pf-2",
        title: "Control flow under pressure",
        rung: "Foundation",
        premise:
          "Branches are cheap to write and expensive to be wrong about. Off-by-one is not carelessness, it is an unexamined boundary.",
        probes: ["loop invariants", "boundary conditions", "early return"],
        lessons: [
          L("pf-2-1", "Conditions as sets, not questions", "concept", 24, "Rewrite nested branches as disjoint cases"),
          L("pf-2-2", "The loop invariant", "concept", 38, "State an invariant that proves a loop terminates correctly"),
          L("pf-2-3", "Off-by-one, dissected", "teardown", 30, "Locate the boundary error in unfamiliar code"),
          L("pf-2-4", "Boundary drills", "drill", 40, "Write the correct bound on the first attempt"),
        ],
      },
      {
        id: "pf-3",
        title: "Functions and contracts",
        rung: "Working",
        premise:
          "A function is a promise. Most bugs are a promise nobody wrote down being quietly broken.",
        probes: ["pre/postconditions", "purity", "error signalling"],
        lessons: [
          L("pf-3-1", "Preconditions you can check", "concept", 28, "Reject bad input at the boundary instead of mid-function"),
          L("pf-3-2", "Pure by default, effectful on purpose", "concept", 30, "Separate a calculation from its side effect"),
          L("pf-3-3", "Returning failure without exceptions", "concept", 26, "Model a fallible operation in the type system"),
          L("pf-3-4", "Contract repair", "drill", 42, "Add the missing contract to five broken functions"),
        ],
      },
      {
        id: "pf-4",
        title: "Data shapes",
        rung: "Working",
        premise:
          "Choosing the wrong container is the most expensive decision a junior makes, and it is invisible until the data grows.",
        probes: ["cost model", "container choice", "invariants in structure"],
        lessons: [
          L("pf-4-1", "Arrays, maps, sets and their real costs", "concept", 32, "Pick a container from an access pattern"),
          L("pf-4-2", "Make illegal states unrepresentable", "concept", 34, "Restructure data so a bug cannot be typed"),
          L("pf-4-3", "Normalisation without a database", "concept", 28, "Remove duplicated truth from in-memory state"),
          L("pf-4-4", "Reshape drills", "drill", 45, "Convert a broken shape into a sound one"),
        ],
      },
    ],
  },

  {
    slug: "algorithms-under-time",
    title: "Algorithms under time",
    tagline: "Not puzzles. The reasoning interviews actually test",
    discipline: "Problem solving",
    hours: 96,
    runMinutes: 90,
    firstPassRate: 0.23,
    premise:
      "Grinding problem sets teaches pattern recall, which a model now does better than you. What survives is the ability to derive a bound and defend it out loud.",
    modules: [
      {
        id: "al-1",
        title: "Complexity you can defend",
        rung: "Working",
        premise:
          "Saying O(n log n) is not analysis. Being able to say why the log appears, and when it disappears, is.",
        probes: ["amortised cost", "recurrence solving", "constant factors that matter"],
        lessons: [
          L("al-1-1", "Where the log comes from", "concept", 30, "Derive a bound from a recurrence rather than recall it"),
          L("al-1-2", "Amortised analysis without hand-waving", "concept", 36, "Justify a dynamic array's push cost"),
          L("al-1-3", "When constants beat asymptotics", "teardown", 28, "Choose the slower algorithm and be right"),
          L("al-1-4", "Bound derivation drills", "drill", 50, "Produce a tight bound for unseen code"),
        ],
      },
      {
        id: "al-2",
        title: "Search and ordering",
        rung: "Working",
        premise:
          "Binary search is four lines and is written wrong by working engineers roughly half the time.",
        probes: ["invariant-driven binary search", "stability", "partial ordering"],
        lessons: [
          L("al-2-1", "Binary search from the invariant", "concept", 34, "Write it correct the first time, every time"),
          L("al-2-2", "Search on the answer, not the array", "concept", 40, "Recognise monotone predicates in disguise"),
          L("al-2-3", "Sorting: stability and comparators", "concept", 26, "Explain when stability changes the result"),
          L("al-2-4", "Predicate hunting", "drill", 48, "Reduce an optimisation problem to a search"),
        ],
      },
      {
        id: "al-3",
        title: "Graphs as a modelling tool",
        rung: "Professional",
        premise:
          "The hard part is never the traversal. It is noticing the problem was a graph.",
        probes: ["problem-to-graph reduction", "traversal choice", "cycle handling"],
        lessons: [
          L("al-3-1", "Spotting the hidden graph", "concept", 38, "Convert a word problem into nodes and edges"),
          L("al-3-2", "BFS, DFS and what each one buys", "concept", 32, "Justify the traversal from the question asked"),
          L("al-3-3", "Topological order and deadlock", "concept", 34, "Detect an impossible ordering"),
          L("al-3-4", "Shortest path variants", "concept", 40, "Choose between Dijkstra, BFS and DP correctly"),
          L("al-3-5", "Reduction drills", "drill", 55, "Model six unfamiliar problems as graphs"),
        ],
      },
      {
        id: "al-4",
        title: "Dynamic programming without memorisation",
        rung: "Professional",
        premise:
          "Memorised DP templates collapse the moment the problem is slightly rotated. State design does not.",
        probes: ["state definition", "transition derivation", "space reduction"],
        lessons: [
          L("al-4-1", "Define the state first", "concept", 42, "Write a state definition before any code"),
          L("al-4-2", "From recursion to table", "concept", 36, "Mechanically convert memoisation to iteration"),
          L("al-4-3", "Rolling the dimension away", "concept", 30, "Reduce space without breaking correctness"),
          L("al-4-4", "State design drills", "drill", 60, "Design state for problems you have not seen"),
        ],
      },
    ],
  },

  {
    slug: "production-frontend",
    title: "Production frontend",
    tagline: "Interfaces that survive real users and real networks",
    discipline: "Web engineering",
    hours: 88,
    runMinutes: 90,
    firstPassRate: 0.34,
    premise:
      "Building a component is easy. Building one that behaves correctly while offline, mid-flight, half-loaded and operated by keyboard is the job.",
    modules: [
      {
        id: "fe-1",
        title: "Rendering and the browser",
        rung: "Working",
        premise:
          "Layout thrash and reflow are not mysteries. They are a pipeline you can read.",
        probes: ["reflow triggers", "paint cost", "hydration boundaries"],
        lessons: [
          L("fe-1-1", "The rendering pipeline, honestly", "concept", 32, "Name which property change triggers layout"),
          L("fe-1-2", "Why your list janks", "teardown", 30, "Diagnose jank from a flame chart"),
          L("fe-1-3", "Server, client and the seam between", "concept", 40, "Place a component on the correct side"),
          L("fe-1-4", "Hydration mismatch autopsies", "drill", 38, "Find the cause in five broken pages"),
        ],
      },
      {
        id: "fe-2",
        title: "State that does not rot",
        rung: "Professional",
        premise:
          "Most frontend bugs are two copies of the truth drifting apart.",
        probes: ["server vs client state", "cache invalidation", "optimistic rollback"],
        lessons: [
          L("fe-2-1", "Server state is not app state", "concept", 34, "Classify each piece of state correctly"),
          L("fe-2-2", "Optimistic updates and rollback", "concept", 38, "Write an update that survives a failed request"),
          L("fe-2-3", "Derived state and the useEffect trap", "teardown", 30, "Delete an effect that should never have existed"),
          L("fe-2-4", "Drift hunting", "drill", 45, "Locate desynchronised state in a running app"),
        ],
      },
      {
        id: "fe-3",
        title: "Every state a screen can be in",
        rung: "Professional",
        premise:
          "Empty, loading, partial, error, offline, permission-denied, too-much-data. Shipping only the happy path is the most common failure in this discipline.",
        probes: ["state enumeration", "error recovery", "skeleton correctness"],
        lessons: [
          L("fe-3-1", "Enumerating the seven states", "concept", 28, "List every state before writing markup"),
          L("fe-3-2", "Errors users can act on", "concept", 26, "Rewrite an error into a next action"),
          L("fe-3-3", "Loading without layout shift", "concept", 24, "Build a skeleton that matches final geometry"),
          L("fe-3-4", "State completion drills", "drill", 42, "Fill in the missing states of four screens"),
        ],
      },
      {
        id: "fe-4",
        title: "Access is not an add-on",
        rung: "Senior",
        premise:
          "A keyboard trap is a bug of the same severity as data loss for the person it traps.",
        probes: ["focus management", "semantics", "assistive announcement"],
        lessons: [
          L("fe-4-1", "Focus order and traps", "concept", 32, "Move focus correctly through a modal"),
          L("fe-4-2", "Semantics before ARIA", "concept", 28, "Replace a div-and-role with the right element"),
          L("fe-4-3", "Announcing change to a screen reader", "concept", 30, "Make async results audible"),
          L("fe-4-4", "Keyboard-only repair", "drill", 44, "Fix three components using no mouse at all"),
        ],
      },
    ],
  },

  {
    slug: "backend-systems",
    title: "Backend systems",
    tagline: "Correctness when the network is hostile",
    discipline: "Systems",
    hours: 104,
    runMinutes: 105,
    firstPassRate: 0.27,
    premise:
      "Anyone can return JSON. The discipline is what happens on the second identical request, the partial write, and the retry storm.",
    modules: [
      {
        id: "be-1",
        title: "Interfaces that outlive their authors",
        rung: "Working",
        premise: "An API is a contract you cannot recall once someone depends on it.",
        probes: ["idempotency", "versioning", "pagination correctness"],
        lessons: [
          L("be-1-1", "Idempotency keys, properly", "concept", 34, "Make a double-charge impossible"),
          L("be-1-2", "Cursor beats offset", "concept", 26, "Explain why page two skips rows under writes"),
          L("be-1-3", "Versioning without a rewrite", "concept", 30, "Evolve a schema without breaking clients"),
          L("be-1-4", "Contract breakage drills", "drill", 44, "Spot the breaking change in six diffs"),
        ],
      },
      {
        id: "be-2",
        title: "Data integrity",
        rung: "Professional",
        premise:
          "Isolation levels are not database trivia. They decide whether your ledger is wrong.",
        probes: ["transaction boundaries", "isolation anomalies", "index reasoning"],
        lessons: [
          L("be-2-1", "The anomalies each level permits", "concept", 40, "Predict a lost update before it happens"),
          L("be-2-2", "Where the transaction should begin", "concept", 32, "Draw the boundary around the invariant"),
          L("be-2-3", "Reading a query plan", "teardown", 36, "Explain why the index was ignored"),
          L("be-2-4", "Race reproduction", "drill", 50, "Trigger a documented anomaly on purpose"),
        ],
      },
      {
        id: "be-3",
        title: "Failure as a normal condition",
        rung: "Professional",
        premise:
          "The network will drop your request after the write and before the response. Design for that as the default case.",
        probes: ["retry semantics", "backpressure", "partial failure"],
        lessons: [
          L("be-3-1", "Retries that do not amplify", "concept", 34, "Add jitter and a budget, and say why"),
          L("be-3-2", "Timeouts, deadlines and cascades", "concept", 32, "Propagate a deadline across services"),
          L("be-3-3", "Queues, backpressure and the lie of infinite buffers", "concept", 36, "Choose shedding over queuing"),
          L("be-3-4", "Chaos drills", "drill", 55, "Keep an invariant while faults are injected"),
        ],
      },
      {
        id: "be-4",
        title: "Operating what you shipped",
        rung: "Senior",
        premise:
          "Code you cannot observe is code you cannot own.",
        probes: ["signal selection", "incident reasoning", "rollback safety"],
        lessons: [
          L("be-4-1", "Four signals worth paging on", "concept", 28, "Cut an alert set down to what matters"),
          L("be-4-2", "Reading an incident backwards", "teardown", 40, "Reconstruct a cause from traces alone"),
          L("be-4-3", "Migrations you can roll back", "concept", 34, "Split a destructive change into safe steps"),
          L("be-4-4", "Incident simulation", "drill", 60, "Diagnose a live fault under a clock"),
        ],
      },
    ],
  },

  {
    slug: "solana-program-engineering",
    title: "Solana program engineering",
    tagline: "On-chain code where mistakes are permanent and paid for",
    discipline: "Web3",
    hours: 92,
    runMinutes: 105,
    firstPassRate: 0.19,
    premise:
      "Every other discipline forgives a bad deploy. Here the bug is public, adversarial, and funded.",
    modules: [
      {
        id: "sol-1",
        title: "The account model",
        rung: "Working",
        premise:
          "Solana does not have contract storage. Understanding that one difference removes most beginner confusion at a stroke.",
        probes: ["account ownership", "rent", "PDA derivation"],
        lessons: [
          L("sol-1-1", "Accounts, owners and lamports", "concept", 34, "Say who may write to a given account"),
          L("sol-1-2", "PDAs and why bumps exist", "concept", 38, "Derive an address and justify the seeds"),
          L("sol-1-3", "Rent and account sizing", "concept", 24, "Size an account before allocating it"),
          L("sol-1-4", "Derivation drills", "drill", 40, "Design seed schemes for five features"),
        ],
      },
      {
        id: "sol-2",
        title: "Instructions and composition",
        rung: "Professional",
        premise:
          "A transaction is atomic across programs. That is the power and the entire attack surface.",
        probes: ["CPI safety", "signer checks", "atomicity reasoning"],
        lessons: [
          L("sol-2-1", "Cross-program invocation", "concept", 36, "Invoke another program and keep authority straight"),
          L("sol-2-2", "Signer and owner checks", "concept", 34, "Add the check that stops account substitution"),
          L("sol-2-3", "Compute budget as a design constraint", "concept", 28, "Fit logic inside the unit limit"),
          L("sol-2-4", "Composition drills", "drill", 46, "Wire three programs into one atomic action"),
        ],
      },
      {
        id: "sol-3",
        title: "Adversarial review",
        rung: "Senior",
        premise:
          "You will read hostile code more often than you write novel code. This module is entirely other people's bugs.",
        probes: ["missing validation", "arithmetic safety", "reinitialisation"],
        lessons: [
          L("sol-3-1", "Account substitution attacks", "teardown", 40, "Break a program by swapping one account"),
          L("sol-3-2", "Arithmetic and rounding exploits", "teardown", 36, "Extract value from a rounding direction"),
          L("sol-3-3", "Reinitialisation and close-account bugs", "teardown", 34, "Revive a closed account"),
          L("sol-3-4", "Audit under a clock", "drill", 65, "Find three planted bugs in ninety minutes"),
        ],
      },
    ],
  },

  {
    slug: "engineering-judgement",
    title: "Engineering judgement",
    tagline: "The senior rung, which is not about code",
    discipline: "Craft",
    hours: 62,
    runMinutes: 75,
    firstPassRate: 0.16,
    premise:
      "Seniority is not more syntax. It is choosing what not to build, sizing a risk, and writing so the next person is not stranded.",
    modules: [
      {
        id: "ej-1",
        title: "Decisions and their record",
        rung: "Senior",
        premise:
          "An undocumented decision is re-litigated every six months by people with less context than you had.",
        probes: ["tradeoff articulation", "reversibility", "written reasoning"],
        lessons: [
          L("ej-1-1", "One-way and two-way doors", "concept", 26, "Sort decisions by cost of reversal"),
          L("ej-1-2", "Writing a decision record", "concept", 32, "Record a choice so it survives your departure"),
          L("ej-1-3", "Estimating with a stated error bar", "concept", 28, "Give a range and defend its width"),
          L("ej-1-4", "Decision drills", "drill", 45, "Write three records under time pressure"),
        ],
      },
      {
        id: "ej-2",
        title: "Reviewing other people's work",
        rung: "Senior",
        premise:
          "A review that only finds style problems is a review that missed the bug.",
        probes: ["defect detection", "severity ranking", "feedback that lands"],
        lessons: [
          L("ej-2-1", "Reading a diff for behaviour, not style", "concept", 34, "Find the behavioural change in a large diff"),
          L("ej-2-2", "Ranking findings by blast radius", "concept", 26, "Order five findings correctly"),
          L("ej-2-3", "Saying the hard thing well", "concept", 24, "Reject work without losing the person"),
          L("ej-2-4", "Live review drills", "drill", 50, "Review four unfamiliar diffs against a clock"),
        ],
      },
    ],
  },
];

export const RUNGS: Rung[] = ["Foundation", "Working", "Professional", "Senior"];

export function getTrack(slug: string) {
  return TRACKS.find((t) => t.slug === slug);
}

export function trackStats() {
  const modules = TRACKS.reduce((n, t) => n + t.modules.length, 0);
  const lessons = TRACKS.reduce(
    (n, t) => n + t.modules.reduce((m, mod) => m + mod.lessons.length, 0),
    0,
  );
  const hours = TRACKS.reduce((n, t) => n + t.hours, 0);
  return { tracks: TRACKS.length, modules, lessons, hours };
}
