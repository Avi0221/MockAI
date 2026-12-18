import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Domain from '../models/Domain.js';
import Question from '../models/Question.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import PlatformConfig from '../models/PlatformConfig.js';

const DOMAINS = [
  {
    title: 'Java Developer',
    slug: 'java-developer',
    description: 'Core Java, JVM internals, concurrency, Spring Boot, microservices, and REST APIs.',
    icon: 'Coffee',
    questions: [
      {
        questionText: 'What is the difference between an interface and an abstract class in Java 8 and later?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Abstract classes can have instance state/fields and constructors',
          'Interfaces support default and static methods since Java 8',
          'A class can implement multiple interfaces but extend only one abstract class',
        ],
        tags: ['core-java', 'oop'],
      },
      {
        questionText: 'How do HashMap and ConcurrentHashMap differ internally, and when would you choose one over the other?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'HashMap is not thread-safe and allows one null key',
          'ConcurrentHashMap uses CAS and fine-grained bucket locking (synchronized on bin head in Java 8+)',
          'ConcurrentHashMap disallows null keys/values to avoid ambiguity in concurrent lookups',
        ],
        tags: ['collections', 'concurrency'],
      },
      {
        questionText: 'Explain how JVM Garbage Collection works across generations and how you tune GC pauses for a low-latency Spring Boot service.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Young generation (Eden, Survivor spaces) vs Old generation',
          'Minor GC vs Major/Full GC and Stop-The-World pauses',
          'G1GC or ZGC selection, heap sizing, allocation rate profiling',
        ],
        tags: ['jvm', 'performance'],
      },
      {
        questionText: 'What is the purpose of the equals() and hashCode() contract in Java?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Equal objects must produce the same hashCode',
          'Hash-based collections like HashMap and HashSet rely on hashCode for bucket placement',
          'Overriding only equals breaks lookup and duplicate prevention',
        ],
        tags: ['core-java', 'collections'],
      },
      {
        questionText: 'How does Spring Boot auto-configuration work under the hood?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          '@SpringBootApplication includes @EnableAutoConfiguration',
          'AutoConfiguration.imports / spring.factories loads candidate configurations',
          '@ConditionalOnClass, @ConditionalOnMissingBean, and @ConditionalOnProperty guard bean creation',
        ],
        tags: ['spring-boot', 'architecture'],
      },
      {
        questionText: 'Explain the N+1 query problem in JPA/Hibernate and concrete ways to resolve it.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Lazy-loaded associations trigger 1 parent query plus N child queries',
          'Solutions include JOIN FETCH, @EntityGraph, and batch fetching',
          'Beware pagination issues with collection JOIN FETCH in memory',
        ],
        tags: ['jpa', 'database'],
      },
      {
        questionText: 'What is the difference between checked and unchecked exceptions in Java, and what are best practices in REST APIs?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Checked exceptions extend Exception and must be declared or caught',
          'Unchecked exceptions extend RuntimeException',
          'Global @ControllerAdvice / @RestControllerAdvice maps domain exceptions to clean HTTP status codes',
        ],
        tags: ['exceptions', 'rest-api'],
      },
      {
        questionText: 'How do CompletableFuture and Virtual Threads (Project Loom) solve different concurrency problems in Java?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'CompletableFuture composes asynchronous non-blocking pipelines',
          'Virtual threads (Java 21) are lightweight JVM-managed threads mounted on carrier threads',
          'Virtual threads simplify blocking I/O code without pinning traps on synchronized blocks',
        ],
        tags: ['concurrency', 'java-21'],
      },
      {
        questionText: 'Explain the volatile keyword in Java and what guarantees it does and does not provide.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Guarantees visibility across threads and prevents instruction reordering via happens-before',
          'Does NOT guarantee atomicity for compound operations like i++',
          'Use AtomicInteger or synchronized for atomic updates',
        ],
        tags: ['memory-model', 'concurrency'],
      },
      {
        questionText: 'How would you design an idempotent payment or order-creation endpoint in a Java microservices architecture?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Client-supplied Idempotency-Key header stored with request hash and response',
          'Database unique constraints or optimistic locking to prevent race conditions',
          'Transactional outbox pattern for reliable event publishing',
        ],
        tags: ['microservices', 'system-design'],
      },
      {
        questionText: 'What are Java Streams and how do intermediate operations differ from terminal operations?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Intermediate operations (map, filter) are lazy and return a Stream',
          'Terminal operations (collect, forEach, reduce) trigger pipeline evaluation',
          'Streams cannot be reused once consumed',
        ],
        tags: ['streams', 'java-8'],
      },
      {
        questionText: 'How do you handle distributed transactions across multiple Spring Boot services without two-phase commit?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Saga pattern (choreography via events or orchestration via state machine)',
          'Compensating transactions on failure',
          'Eventual consistency and idempotent consumers',
        ],
        tags: ['microservices', 'distributed-systems'],
      },
    ],
  },
  {
    title: 'Python Developer',
    slug: 'python-developer',
    description: 'Python internals, async I/O, Django/FastAPI, data structures, testing, and performance.',
    icon: 'Terminal',
    questions: [
      {
        questionText: 'What is the Global Interpreter Lock (GIL) in CPython and how does it affect multi-threaded vs multi-process programs?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Mutex protecting CPython object reference counting so one thread executes Python bytecode at a time',
          'I/O-bound threads still benefit because GIL is released during I/O',
          'CPU-bound workloads should use multiprocessing or C extensions',
        ],
        tags: ['cpython', 'concurrency'],
      },
      {
        questionText: 'Explain the difference between a list, a tuple, and a generator in Python.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Lists are mutable dynamic arrays; tuples are immutable sequences',
          'Generators yield items lazily using yield and consume O(1) memory',
          'Tuples are hashable when their elements are hashable',
        ],
        tags: ['data-structures', 'fundamentals'],
      },
      {
        questionText: 'How do Python decorators work, and why should you use functools.wraps when writing one?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Functions taking a callable and returning a wrapped callable',
          'functools.wraps preserves __name__, __doc__, and signature metadata',
          'Common uses: logging, auth checks, caching, retries',
        ],
        tags: ['decorators', 'functions'],
      },
      {
        questionText: 'What is the danger of using a mutable default argument in a Python function definition?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Default argument objects are evaluated once at function definition time',
          'Mutations persist across subsequent calls',
          'Pattern: default to None and initialize inside the function body',
        ],
        tags: ['fundamentals', 'gotchas'],
      },
      {
        questionText: 'How does asyncio event loop scheduling work in FastAPI or aiohttp, and what happens if you run blocking code inside an async def endpoint?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Cooperative multitasking on a single event loop thread via await',
          'Blocking synchronous calls freeze the entire event loop for all concurrent requests',
          'Offload blocking work to threadpool (run_in_executor) or process pool',
        ],
        tags: ['asyncio', 'fastapi'],
      },
      {
        questionText: 'Explain shallow copy vs deep copy in Python and when each is appropriate.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'copy.copy duplicates outer container while sharing references to nested objects',
          'copy.deepcopy recursively clones nested objects',
          'Deep copy prevents unintended side effects on nested mutable structures',
        ],
        tags: ['memory', 'fundamentals'],
      },
      {
        questionText: 'How do context managers (__enter__ and __exit__ or contextlib) ensure safe resource cleanup?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'with statement guarantees __exit__ runs even when exceptions occur',
          'Used for file handles, DB connections, locks',
          '@contextmanager generator pattern simplifies custom context managers',
        ],
        tags: ['pythonic', 'resources'],
      },
      {
        questionText: 'How does Python memory management and garbage collection work (reference counting + cyclic GC)?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Primary mechanism is reference counting with immediate deallocation at zero',
          'Generational cyclic garbage collector detects reference cycles',
          'Weak references (weakref) help avoid cycles in caches/observers',
        ],
        tags: ['internals', 'memory'],
      },
      {
        questionText: 'Compare Django ORM and SQLAlchemy in terms of architecture, session management, and complex query control.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Django ORM follows Active Record pattern tightly coupled with Django',
          'SQLAlchemy follows Data Mapper pattern with explicit Unit of Work / Session',
          'SQLAlchemy excels at complex joins, CTEs, and framework-agnostic usage',
        ],
        tags: ['orm', 'databases'],
      },
      {
        questionText: 'How do you structure and scale background task processing in Python web applications?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Message broker (Redis/RabbitMQ) with Celery, Dramatiq, or RQ',
          'Idempotent tasks, dead-letter queues, exponential backoff retries',
          'Monitoring worker concurrency, memory leaks, and task timeouts',
        ],
        tags: ['architecture', 'celery'],
      },
      {
        questionText: 'What are *args and **kwargs, and how do type hints (typing module) improve large Python codebases?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          '*args collects positional arguments as a tuple; **kwargs collects keyword args as a dict',
          'Type hints enable static checking via mypy/pyright and better IDE tooling',
          'Runtime execution ignores hints unless validated by libraries like Pydantic',
        ],
        tags: ['typing', 'syntax'],
      },
      {
        questionText: 'How would you profile and optimize a slow Python API endpoint that consumes excessive memory and CPU?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Measure first with cProfile, py-spy, tracemalloc, or memory_profiler',
          'Identify N+1 queries, large eager list allocations, or unindexed DB lookups',
          'Apply generators, vectorization/C-backed libraries, caching, or algorithmic improvements',
        ],
        tags: ['profiling', 'optimization'],
      },
    ],
  },
  {
    title: 'DevOps Engineer',
    slug: 'devops-engineer',
    description: 'Docker, Kubernetes, CI/CD pipelines, Terraform IaC, Linux networking, and observability.',
    icon: 'Server',
    questions: [
      {
        questionText: 'Explain the difference between a Docker image and a container, and how multi-stage Dockerfiles reduce image size.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Image is an immutable layered filesystem template; container is a running instance with a writable layer',
          'Multi-stage builds compile/bundle in a heavy builder stage and copy only runtime artifacts to a slim/distroless base',
          'Reduces attack surface and pull times',
        ],
        tags: ['docker', 'containers'],
      },
      {
        questionText: 'Walk through what happens in Kubernetes when a Deployment triggers a rolling update.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Deployment controller creates a new ReplicaSet',
          'Scales new pods up and old pods down respecting maxSurge and maxUnavailable',
          'Readiness probes must pass before traffic routes through Service endpoints',
        ],
        tags: ['kubernetes', 'deployments'],
      },
      {
        questionText: 'How do you design a zero-downtime CI/CD pipeline with automated rollback for a production web service?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Automated build, unit/integration tests, security scanning, and artifact signing',
          'Blue-green or canary rollout with health/SLO checks (error rate, latency)',
          'Backward-compatible DB migrations (expand-and-contract pattern) to enable safe rollback',
        ],
        tags: ['cicd', 'release-engineering'],
      },
      {
        questionText: 'What is Infrastructure as Code (IaC), and how does Terraform manage state safely in a team environment?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Declarative provisioning of infrastructure versioned in Git',
          'Remote state backend (e.g., S3 + DynamoDB or Terraform Cloud) with state locking',
          'Prevents concurrent apply race conditions and drift',
        ],
        tags: ['terraform', 'iac'],
      },
      {
        questionText: 'Explain the difference between Kubernetes Liveness, Readiness, and Startup probes.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Readiness determines whether a pod receives Service traffic',
          'Liveness restarts a pod if it is deadlocked or unhealthy',
          'Startup gives slow-booting apps time before liveness checks begin',
        ],
        tags: ['kubernetes', 'reliability'],
      },
      {
        questionText: 'What are the Three Pillars of Observability, and how do you use them during a production latency spike?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Metrics (aggregated time-series), Logs (structured event records), Traces (distributed request spans)',
          'Start with metrics/SLOs to isolate affected service, use traces for slow span, inspect correlated logs by trace ID',
        ],
        tags: ['observability', 'sre'],
      },
      {
        questionText: 'How do you manage secrets securely across CI/CD pipelines and Kubernetes clusters?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Never commit plaintext secrets to Git',
          'Use OIDC federation instead of static cloud keys in CI',
          'External Secrets Operator, Vault, or KMS-encrypted secrets with RBAC and rotation',
        ],
        tags: ['security', 'kubernetes'],
      },
      {
        questionText: 'Diagnose a Kubernetes Pod stuck in CrashLoopBackOff or ImagePullBackOff.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'kubectl describe pod and kubectl logs --previous',
          'ImagePullBackOff: wrong image tag, registry auth/imagePullSecret, or network egress',
          'CrashLoopBackOff: app startup crash, missing env/config, OOMKilled (exit 137), or aggressive liveness probe',
        ],
        tags: ['kubernetes', 'troubleshooting'],
      },
      {
        questionText: 'Explain how DNS resolution, NAT, and Load Balancers route a user HTTPS request to a backend pod.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'DNS resolves domain to cloud L4/L7 Load Balancer',
          'TLS termination at LB or Ingress Controller',
          'Ingress routes to Kubernetes Service ClusterIP/kube-proxy/iptables or IPVS to target Pod IP',
        ],
        tags: ['networking', 'linux'],
      },
      {
        questionText: 'What is the difference between Horizontal Pod Autoscaler (HPA) and Cluster Autoscaler?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'HPA scales the number of pod replicas based on CPU, memory, or custom metrics',
          'Cluster Autoscaler adds or removes worker nodes when pods are unschedulable or nodes are underutilized',
        ],
        tags: ['kubernetes', 'scaling'],
      },
      {
        questionText: 'How do you handle high-cardinality metrics explosion in Prometheus and control monitoring costs?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Avoid unbounded labels like user_id, request_id, or raw URLs in metric labels',
          'Drop or relabel noisy metrics at scrape config, use recording rules for pre-aggregation',
          'Use logs/traces for high-cardinality debugging instead of metrics',
        ],
        tags: ['prometheus', 'observability'],
      },
      {
        questionText: 'What steps should happen during and after a Sev-1 production incident (blameless postmortem)?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Mitigate customer impact first (rollback, failover, feature flag) before deep root-cause hunting',
          'Clear incident commander and communication updates',
          'Blameless postmortem documenting timeline, root cause, contributing factors, and tracked action items',
        ],
        tags: ['sre', 'incident-management'],
      },
    ],
  },
  {
    title: 'Software Engineer',
    slug: 'software-engineer',
    description: 'Data structures, algorithms, system design, databases, APIs, and clean architecture.',
    icon: 'Code2',
    questions: [
      {
        questionText: 'Compare SQL (relational) and NoSQL databases. How do you decide which one fits a new product?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Relational DBs enforce schemas, ACID transactions, and complex joins',
          'NoSQL offers flexible schemas and horizontal scaling patterns for specific access models',
          'Choose based on consistency needs, relational integrity, query patterns, and scale',
        ],
        tags: ['databases', 'architecture'],
      },
      {
        questionText: 'Explain how database indexing (like B-Trees) speeds up reads and what trade-offs indexes introduce.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'B-Tree keeps sorted keys enabling O(log N) lookups and range scans',
          'Write amplification on INSERT/UPDATE/DELETE and extra disk/RAM usage',
          'Composite index column ordering matters (leftmost prefix rule)',
        ],
        tags: ['databases', 'performance'],
      },
      {
        questionText: 'Design a distributed rate limiter for an API gateway handling 50,000 requests per second.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Algorithms: Token Bucket, Leaky Bucket, Sliding Window Log/Counter',
          'Centralized atomic store like Redis with Lua scripts to avoid race conditions',
          'Failure mode decision (fail-open vs fail-closed) and local in-memory fallback',
        ],
        tags: ['system-design', 'scalability'],
      },
      {
        questionText: 'What is the time and space complexity of finding two numbers in an unsorted array that sum to a target, and how do you optimize it?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Brute force nested loops: O(n^2) time, O(1) space',
          'Hash map storing seen complements: O(n) time, O(n) space',
          'Sorted two-pointer approach: O(n log n) time, O(1) extra space',
        ],
        tags: ['algorithms', 'dsa'],
      },
      {
        questionText: 'Explain JWT authentication vs stateful server-side sessions, including security trade-offs.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Sessions store state on server/Redis and are trivially revocable',
          'JWTs are stateless signed tokens that scale without shared session lookup, but hard to revoke before expiry',
          'Mitigations: short-lived access tokens + refresh token rotation + HttpOnly cookies',
        ],
        tags: ['security', 'auth'],
      },
      {
        questionText: 'What is the CAP theorem, and why do modern distributed databases talk about PACELC as well?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'During a network partition (P), a distributed system chooses between Consistency (C) and Availability (A)',
          'PACELC extends CAP: even without partitions (Else), there is a Latency vs Consistency trade-off',
        ],
        tags: ['distributed-systems', 'system-design'],
      },
      {
        questionText: 'How do caching strategies like Cache-Aside, Write-Through, and Write-Behind work, and how do you prevent cache stampedes?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Cache-Aside: app checks cache, falls back to DB, populates cache',
          'Write-Through updates cache and DB synchronously; Write-Behind batches DB writes asynchronously',
          'Stampede prevention: singleflight/mutex locks, probabilistic early expiration, jittered TTLs',
        ],
        tags: ['caching', 'system-design'],
      },
      {
        questionText: 'What are RESTful API design best practices around pagination, idempotency, and error handling?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Cursor-based pagination outperforms offset pagination on large/changing datasets',
          'PUT/DELETE/GET should be idempotent; POST uses idempotency keys when needed',
          'Consistent structured error payloads with appropriate 4xx vs 5xx status codes',
        ],
        tags: ['api-design', 'backend'],
      },
      {
        questionText: 'How would you detect a cycle in a directed graph vs an undirected graph?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Directed: DFS with 3 states (unvisited, visiting/recursion stack, visited) or Kahn’s topological sort',
          'Undirected: DFS tracking parent node or Union-Find (Disjoint Set)',
          'O(V + E) time complexity',
        ],
        tags: ['algorithms', 'graphs'],
      },
      {
        questionText: 'How do you design a URL shortener or pastebin service that handles high read-to-write ratios?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Base62 encoding of unique IDs or counter/KGS vs hashing with collision checks',
          'Read-heavy caching (Redis/CDN) and 301 vs 302 redirect trade-offs for analytics',
          'Partitioning/sharding strategy and TTL cleanup',
        ],
        tags: ['system-design', 'architecture'],
      },
      {
        questionText: 'Explain the SOLID principles with a practical example of how Dependency Inversion improves testability.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion',
          'High-level modules depend on abstractions/interfaces rather than concrete implementations',
          'Allows injecting mocks/fakes in unit tests without hitting real DBs or external APIs',
        ],
        tags: ['clean-code', 'oop'],
      },
      {
        questionText: 'How do WebSockets differ from HTTP long-polling and Server-Sent Events (SSE), and how do you scale WebSockets horizontally?',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'WebSockets offer full-duplex persistent TCP connections; SSE is server-to-client over HTTP',
          'Horizontal scaling requires sticky sessions or a shared pub/sub backplane (e.g., Redis Adapter for Socket.io)',
          'Backpressure, heartbeats, and reconnect handling',
        ],
        tags: ['realtime', 'system-design'],
      },
    ],
  },
  {
    title: 'HR Interview',
    slug: 'hr-interview',
    description: 'Behavioral storytelling (STAR), leadership, conflict resolution, ownership, and culture fit.',
    icon: 'Users',
    questions: [
      {
        questionText: 'Tell me about yourself and walk me through the journey that brought you to your target role.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Concise 60–90 second narrative connecting past experience, key skills, and future goals',
          'Relevance to the target role without rambling through every school detail',
        ],
        tags: ['introduction', 'communication'],
      },
      {
        questionText: 'Describe a time you faced a tight deadline or shifting requirements. How did you prioritize and deliver?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Structured STAR format (Situation, Task, Action, Result)',
          'Clear trade-off communication with stakeholders',
          'Quantifiable or concrete outcome',
        ],
        tags: ['prioritization', 'star'],
      },
      {
        questionText: 'Tell me about a significant disagreement with a teammate or manager. How did you handle it?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Focused on data/problem rather than personal ego',
          'Active listening to understand the other perspective',
          'Constructive resolution and preserved working relationship',
        ],
        tags: ['conflict-resolution', 'collaboration'],
      },
      {
        questionText: 'Describe a mistake or failure in a project you owned. What happened and what changed afterward?',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Genuine ownership without blaming teammates',
          'Immediate mitigation steps taken',
          'Concrete systemic or habit change to prevent recurrence',
        ],
        tags: ['ownership', 'growth-mindset'],
      },
      {
        questionText: 'Tell me about a time you had to learn an unfamiliar technology or domain quickly to solve a problem.',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Structured learning strategy (docs, small prototype, peer review)',
          'Delivered tangible result under time constraints',
        ],
        tags: ['adaptability', 'learning'],
      },
      {
        questionText: 'Describe a situation where you went beyond your formal responsibilities to help your team or improve a process.',
        difficulty: 'Intermediate',
        expectedKeyPoints: [
          'Proactive identification of a bottleneck or pain point',
          'Initiative taken and measurable team impact',
        ],
        tags: ['initiative', 'leadership'],
      },
      {
        questionText: 'How do you handle receiving critical feedback on your work during a code review or performance check-in?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Separates work artifact from self-worth',
          'Asks clarifying questions and acts on valid feedback promptly',
        ],
        tags: ['feedback', 'emotional-intelligence'],
      },
      {
        questionText: 'Tell me about a complex decision you had to make with incomplete information or ambiguity.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Identified assumptions and key risks',
          'Made a reversible or phased decision and validated early',
          'Communicated rationale clearly to stakeholders',
        ],
        tags: ['decision-making', 'ambiguity'],
      },
      {
        questionText: 'Describe a time you mentored someone or elevated the engineering/team standards around you.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Tailored guidance rather than simply doing the work for them',
          'Measurable improvement in team quality or velocity',
        ],
        tags: ['mentorship', 'leadership'],
      },
      {
        questionText: 'What motivates you in your daily work, and what kind of team culture helps you do your best work?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Authentic alignment with problem-solving, ownership, and collaboration',
          'Clear self-awareness of working style',
        ],
        tags: ['culture-fit', 'motivation'],
      },
      {
        questionText: 'Tell me about a time you had to push back on a stakeholder or product request that seemed unrealistic.',
        difficulty: 'Advanced',
        expectedKeyPoints: [
          'Used evidence, effort estimates, and risk impact rather than a flat "no"',
          'Offered constructive alternatives or phased scope',
        ],
        tags: ['stakeholder-management', 'communication'],
      },
      {
        questionText: 'Where do you see your technical and professional growth over the next 2–3 years?',
        difficulty: 'Beginner',
        expectedKeyPoints: [
          'Realistic progression aligned with depth, impact, and continuous learning',
          'Connects personal ambition with contributing value to the team',
        ],
        tags: ['career-goals', 'vision'],
      },
    ],
  },
];

const PLANS = [
  {
    name: 'Free Trial',
    price: 0,
    currency: 'INR',
    durationDays: 14,
    interviewCredits: 1,
    allowedDurations: [15],
    features: [
      '1 free 15-minute AI mock interview',
      'Resume or Domain interview mode',
      'English (en-US) or Hindi (hi-IN) voice support',
      'Detailed AI evaluation rubric report',
    ],
    isActive: true,
    isDefaultFreeTrial: true,
  },
  {
    name: 'Starter Prep',
    price: 499,
    currency: 'INR',
    durationDays: 30,
    interviewCredits: 5,
    allowedDurations: [15, 30],
    features: [
      '5 AI mock interviews (15 or 30 mins)',
      'Resume deep-dive & all technical domains',
      'Dynamic follow-up questioning',
      'Score progression analytics & topic recommendations',
    ],
    isActive: true,
    isDefaultFreeTrial: false,
  },
  {
    name: 'Pro Placement',
    price: 1299,
    currency: 'INR',
    durationDays: 90,
    interviewCredits: 20,
    allowedDurations: [15, 30, 45],
    features: [
      '20 AI mock interviews (15, 30, or 45 mins)',
      'All AI personalities (Professional, Friendly, Strict)',
      'Full 45-minute deep system design & behavioral rounds',
      'Priority evaluation reports & unlimited resume uploads',
    ],
    isActive: true,
    isDefaultFreeTrial: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // 1. Seed PlatformConfig
    let config = await PlatformConfig.findOne();
    if (!config) {
      config = await PlatformConfig.create({});
      console.log('Seeded default PlatformConfig.');
    } else {
      console.log('PlatformConfig already exists, skipping.');
    }

    // 2. Seed SubscriptionPlans
    for (const planData of PLANS) {
      const existingPlan = await SubscriptionPlan.findOne({ name: planData.name });
      if (!existingPlan) {
        await SubscriptionPlan.create(planData);
        console.log(`Seeded plan: ${planData.name}`);
      }
    }

    // 3. Seed Admin User
    const adminEmail = 'avinash@mockai.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('Avinash@0221', 12);
      await User.create({
        name: 'Platform Admin',
        email: adminEmail,
        passwordHash,
        role: 'admin',
        subscription: {
          status: 'active',
          interviewsRemaining: 999,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
        isActive: true,
      });
      console.log('Seeded default Admin account (admin@mockai.com / Admin@123).');
    } else {
      console.log('Admin account already exists, skipping.');
    }

    // 4. Seed Domains and Questions
    for (const domainData of DOMAINS) {
      let domain = await Domain.findOne({ slug: domainData.slug });
      if (!domain) {
        domain = await Domain.create({
          title: domainData.title,
          slug: domainData.slug,
          description: domainData.description,
          icon: domainData.icon,
          isActive: true,
        });
        console.log(`Seeded domain: ${domain.title}`);
      }

      const existingCount = await Question.countDocuments({ domainId: domain._id });
      if (existingCount === 0) {
        const docs = domainData.questions.map((q) => ({
          ...q,
          domainId: domain._id,
        }));
        await Question.insertMany(docs);
        console.log(`Seeded ${docs.length} questions for ${domain.title}`);
      }
    }

    console.log('Database seeding complete.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
