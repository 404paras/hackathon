import type {
  GameFormat,
  ILearningPath,
  ITopicBrief,
  ITopicDeepDive,
  ITopicGame,
  ITopicQuiz,
  IUser,
  IUserProgress,
  IZinePage,
} from '../types/domain.js';
import { getTodayDateString } from '../utils/date.js';

export const DEMO_EMAIL = 'aarav.demo@brainarcade.app';

/** Shape of each pre-seeded mastered topic entry for the demo persona. */
export interface DemoMasteredTopic
  extends Pick<
    IUserProgress,
    'topicSlug' | 'topicTitle' | 'mcqScore' | 'mcqTotal' | 'voiceScore' | 'xpEarned' | 'zineCollected'
  > {}

export function buildDemoLearningPaths(): ILearningPath[] {
  const generatedAt = new Date().toISOString();
  return [
    {
      id: 'sys-design-interview',
      title: 'System Design Interview Track',
      description:
        'Master high-scale distributed building blocks from traffic routing to sharded data.',
      completionCriteria:
        'Master all 6 modules sequentially (2/3 MCQ or Voice Teach-Back) to complete this track.',
      estimatedMinutes: 30,
      recommended: true,
      focusTag: 'Recommended · Interviews',
      generatedAt,
      modules: [
        {
          order: 1,
          slug: 'load-balancers',
          title: 'Load Balancers',
          summary: 'Distribute traffic cleanly across fleets with health checks and L4/L7 routing.',
          estimatedMinutes: 5,
        },
        {
          order: 2,
          slug: 'redis-caching',
          title: 'Redis Caching',
          summary: 'Cut database latency from 80ms to 1ms using cache-aside and eviction policies.',
          estimatedMinutes: 5,
        },
        {
          order: 3,
          slug: 'cdn-edge-networks',
          title: 'CDN Edge Networks',
          summary: 'Serve static and dynamic payloads from edge PoPs close to every user.',
          estimatedMinutes: 4,
        },
        {
          order: 4,
          slug: 'rate-limiting',
          title: 'Rate Limiting',
          summary: 'Protect APIs against spikes and bots with Token Bucket and Sliding Window.',
          estimatedMinutes: 5,
        },
        {
          order: 5,
          slug: 'consistent-hashing',
          title: 'Consistent Hashing',
          summary: 'Scale cache clusters smoothly without wiping 90% of keys when a server joins.',
          estimatedMinutes: 5,
        },
        {
          order: 6,
          slug: 'database-sharding',
          title: 'Database Sharding',
          summary: 'Split massive tables horizontally across shards while dodging hotspots.',
          estimatedMinutes: 6,
        },
      ],
    },
    {
      id: 'reliability-resilience',
      title: 'Fault Tolerance & Reliability Track',
      description:
        'Build production backends that survive downstream outages, retries, and sudden traffic spikes.',
      completionCriteria:
        'Master all 5 resilience modules sequentially to earn the Reliability Track Seal.',
      estimatedMinutes: 25,
      recommended: false,
      focusTag: 'Production Reliability',
      generatedAt,
      modules: [
        {
          order: 1,
          slug: 'load-balancers',
          title: 'Load Balancers',
          summary: 'Route around failing servers automatically with smart health checks.',
          estimatedMinutes: 5,
        },
        {
          order: 2,
          slug: 'rate-limiting',
          title: 'Rate Limiting',
          summary: 'Shed excess traffic gracefully before downstream databases overload.',
          estimatedMinutes: 5,
        },
        {
          order: 3,
          slug: 'circuit-breakers',
          title: 'Circuit Breakers',
          summary: 'Fail fast when a dependency degrades so cascading outages never spread.',
          estimatedMinutes: 5,
        },
        {
          order: 4,
          slug: 'idempotency-keys',
          title: 'Idempotency Keys',
          summary: 'Make retries 100% safe so payments and mutations never execute twice.',
          estimatedMinutes: 5,
        },
        {
          order: 5,
          slug: 'message-queues',
          title: 'Message Queues',
          summary: 'Buffer traffic bursts asynchronously with durable queues and backpressure.',
          estimatedMinutes: 5,
        },
      ],
    },
    {
      id: 'caching-performance',
      title: 'High-Speed Caching & Latency Track',
      description:
        'Master sub-millisecond performance engineering across Redis, Edge CDNs, invalidation, and probabilistic filters.',
      completionCriteria:
        'Master all 5 performance modules sequentially to conquer latency bottlenecks.',
      estimatedMinutes: 24,
      recommended: false,
      focusTag: 'Latency & Caching',
      generatedAt,
      modules: [
        {
          order: 1,
          slug: 'redis-caching',
          title: 'Redis Caching',
          summary: 'Serve hot reads in under 1ms using cache-aside and smart TTLs.',
          estimatedMinutes: 5,
        },
        {
          order: 2,
          slug: 'cdn-edge-networks',
          title: 'CDN Edge Networks',
          summary: 'Bring assets and API responses physically closer to global users.',
          estimatedMinutes: 4,
        },
        {
          order: 3,
          slug: 'cache-invalidation',
          title: 'Cache Invalidation Strategies',
          summary: 'Compare TTLs, write-through, write-back, and event-driven invalidation.',
          estimatedMinutes: 5,
        },
        {
          order: 4,
          slug: 'consistent-hashing',
          title: 'Consistent Hashing',
          summary: 'Add or remove cache nodes without triggering a cluster-wide miss storm.',
          estimatedMinutes: 5,
        },
        {
          order: 5,
          slug: 'bloom-filters',
          title: 'Bloom Filters',
          summary: 'Reject missing-key lookups in O(1) memory before they hit disk.',
          estimatedMinutes: 5,
        },
      ],
    },
  ];
}

export function buildDemoUserSeed(): Omit<IUser, 'id' | 'createdAt'> {
  const today = getTodayDateString();
  // Set lastActiveDate to yesterday so completing today's Daily Spark bumps streak from 6 -> 7!
  const yesterday = new Date(Date.now() + 5.5 * 3600 * 1000 - 86400 * 1000)
    .toISOString()
    .slice(0, 10);
  const paths = buildDemoLearningPaths();

  return {
    name: 'Aarav Sharma',
    email: DEMO_EMAIL,
    isDemo: true,
    fieldOfStudy: 'Computer Science & System Design',
    fieldsOfStudy: ['Computer Science & System Design'],
    level: 'intermediate',
    goal: 'Crack technical interviews',
    goals: ['Crack technical interviews'],
    preferredLang: 'en-IN',
    streakCount: 6,
    lastActiveDate: yesterday,
    totalXp: 420,
    learningPath: paths[0],
    learningPaths: paths,
    activeLearningPathId: paths[0].id,
    dailySparkTitle: 'Consistent Hashing',
    dailySparkTeaser:
      'Why adding one new server breaks naive modulo hashing — and the circular ring trick used by Discord & Spotify.',
    dailySparkDate: today,
  };
}

export const DEMO_MASTERED_TOPICS: DemoMasteredTopic[] = [
  {
    topicSlug: 'load-balancers',
    topicTitle: 'Load Balancers',
    mcqScore: 3,
    mcqTotal: 3,
    voiceScore: 8.8,
    xpEarned: 125,
    zineCollected: true,
  },
  {
    topicSlug: 'redis-caching',
    topicTitle: 'Redis Caching',
    mcqScore: 3,
    mcqTotal: 3,
    voiceScore: 9.1,
    xpEarned: 126,
  },
  {
    topicSlug: 'cdn-edge-networks',
    topicTitle: 'CDN Edge Networks',
    mcqScore: 2,
    mcqTotal: 3,
    voiceScore: 8.5,
    xpEarned: 104,
  },
  {
    topicSlug: 'rate-limiting',
    topicTitle: 'Rate Limiting',
    mcqScore: 3,
    mcqTotal: 3,
    voiceScore: null,
    xpEarned: 90,
    zineCollected: true,
  },
];

export const DEMO_CONSISTENT_HASHING_BRIEF: ITopicBrief = {
  subtitle: 'How Discord & Amazon scale servers without wiping out 90% of their cache',
  estimatedSeconds: 60,
  analogyTitle: 'The Circular Dinner Table',
  analogy:
    'Imagine a circular dinner table with 4 servers seated around it. Every incoming user request lands on the table edge and walks clockwise until it meets the very first server chair. When a 5th server pulls up a chair, only the guests sitting right before that new chair shift over—everyone else stays untouched!',
  diagram: {
    layout: 'cycle',
    caption: 'Step through how key "user:404" routes cleanly around the Hash Ring without cache storms.',
    exampleInput: 'Cache lookup: GET("user:404") on a 4-server cluster',
    nodes: [
      {
        id: 'req',
        label: 'Incoming Key',
        detail: 'A user ID or cache key ("user:404") passes through a fast hash function like MurmurHash.',
        role: 'start',
        sampleState: 'hash("user:404") -> position 142 deg',
        whatIfBroken: 'Without a uniform hash function, keys pile onto one arc of the ring and overload a single server.',
      },
      {
        id: 'ring',
        label: 'Hash Ring',
        detail: 'Both keys and server IDs live on the exact same circular space from 0 to 2³² − 1.',
        role: 'process',
        sampleState: 'S1@40 deg · S2@130 deg · S3@210 deg · S4@310 deg',
        whatIfBroken: 'If you use hash(key) % N instead of a ring, adding 1 server remaps ~80-90% of all cached keys instantly.',
      },
      {
        id: 'walk',
        label: 'Walk Clockwise',
        detail: 'From the key’s ring angle (142 deg), walk clockwise until you hit the first live server.',
        role: 'highlight',
        sampleState: '142 deg -> first server clockwise is S3 @ 210 deg',
        whatIfBroken: 'Without deterministic clockwise routing, two app servers could look up the same user on different cache nodes.',
      },
      {
        id: 'vnode',
        label: 'Virtual Nodes',
        detail: 'Each physical server claims ~100 virtual positions around the ring so load stays smooth.',
        role: 'process',
        sampleState: 'S3 owns 100 thin slices -> 25% +/- 1% traffic share',
        whatIfBroken: 'With only 1 point per server, random gaps create 3x hotter servers and cascading timeouts.',
      },
      {
        id: 'hit',
        label: 'Minimal Reshuffle',
        detail: 'Adding Server S5 @ 180 deg moves ONLY keys between 130-180 deg — everyone else stays cached!',
        role: 'outcome',
        sampleState: 'S5 joins @ 180 deg -> only ~1/5 keys shift!',
        whatIfBroken: 'During a traffic spike, flushing the whole cache sends a stampede straight into your primary database.',
      },
    ],
    edges: [
      { from: 'req', to: 'ring', label: 'hash(key)' },
      { from: 'ring', to: 'walk', label: 'clockwise' },
      { from: 'walk', to: 'vnode', label: 'balanced' },
      { from: 'vnode', to: 'hit', label: 'served' },
    ],
  },
  realWorldHook:
    'Amazon DynamoDB, Discord, and Apache Cassandra all rely on Consistent Hashing (with virtual nodes) so adding machines during IPL-scale traffic spikes never triggers a catastrophic cache stampede.',
  audioScript:
    'Ever wondered what happens when you add one extra cache server during a huge traffic spike? With normal modulo hashing, nearly ninety percent of your cached keys suddenly point to the wrong server, causing a massive cache miss storm. Consistent hashing fixes this with a clever circular ring. Both servers and data keys are placed around the same circle. Every request simply walks clockwise until it meets the first server. Add a new server, and only its immediate neighbors shift. Simple, elegant, and battle-tested by Discord and Amazon.',
  relatedTopics: ['Database Sharding', 'Virtual Nodes & Hotspots', 'Replication Quorum'],
};

export const DEMO_CONSISTENT_HASHING_DEEP_DIVE: ITopicDeepDive = {
  version: 2,
  primer: {
    whyItMatters:
      'A cache cluster has to decide which server holds which key. The obvious rule breaks the moment you add or lose a server: nearly every key suddenly points somewhere new, every lookup misses, and your database takes the full load at the worst possible time.',
    prerequisites: [
      { term: 'Hash function', meaning: 'Turns any key (like "user:404") into a fixed-size number, the same way every time.' },
      { term: 'Cache hit / miss', meaning: 'A hit finds the data on the cache server; a miss forces a slow trip to the database.' },
    ],
    objectives: [
      'By the end you can explain why hash(key) % N reshuffles almost every key when N changes.',
      'By the end you can find which server owns a key on a hash ring by hand.',
      'By the end you can say what virtual nodes fix and how many keys move when a server joins.',
    ],
  },
  steps: [
    {
      stepNumber: 1,
      title: 'Why naive modulo hashing breaks at scale',
      explanation:
        'The simplest way to spread keys is server = hash(key) % N, where N is the number of servers. It is fast and even, so it works until N changes. The remainder depends directly on N, so changing N changes the answer for almost every key, not just a few. After a resize, most keys point at a server that has never seen them, so those lookups all miss. Those misses land on the database together, which is how a routine scale-up turns into an outage. The fix has to make a key\'s home independent of the total server count.',
      example:
        'A 4-server cache is scaled to 5 servers during a sale, and the hit rate drops from 95% to about 19% for the next few minutes.',
      workedExample: [
        { label: 'Before: N = 4', detail: 'Keys with hashes 10, 11, 12, 13, 14 land on servers 10%4=2, 11%4=3, 12%4=0, 13%4=1, 14%4=2.' },
        { label: 'After: N = 5', detail: 'The same keys now land on 10%5=0, 11%5=1, 12%5=2, 13%5=3, 14%5=4. Every one of these 5 keys moved.' },
        { label: 'In general', detail: 'A key stays only when k%4 equals k%5. That holds for just 4 of every 20 hash values, so about 80% of keys move.' },
      ],
      checkpoint: {
        question: 'A cluster using hash(key) % N grows from 4 to 5 servers. Roughly what share of cached keys now map to a different server?',
        options: ['About 20%', 'About 80%', 'Almost none'],
        correctIndex: 1,
        explanation: 'Only hash values where k%4 == k%5 keep their server, 4 out of every 20, so about 80% move. "About 20%" is the share that stays.',
      },
      keyTakeaway: 'Never tie key placement directly to the total server count N.',
    },
    {
      stepNumber: 2,
      title: 'Putting servers and keys on one ring',
      explanation:
        'Consistent hashing hashes both servers and keys onto the same circle of positions, 0 to 360 degrees in our drawings (in real systems 0 to 2³²−1). A key belongs to the first server you meet walking clockwise from the key\'s position. If you pass the end of the circle you wrap around to 0. Because positions come from the hash and not from N, adding or removing a server only changes ownership near that server. Servers are kept in a sorted list, so finding a key\'s owner is a binary search, O(log M) for M server positions.',
      example:
        'Discord routes a guild\'s traffic by hashing its ID onto a ring of nodes, so a node joining only takes over its neighbour\'s slice.',
      workedExample: [
        { label: 'Place servers', detail: 'S1 at 40°, S2 at 130°, S3 at 210°, S4 at 310°.' },
        { label: 'Hash a key', detail: 'hash("user:404") = 142°. Walk clockwise: 142° → the next server is S3 at 210°.' },
        { label: 'Wrap around', detail: 'A key at 330° has no server before 360°, so it wraps past 0° and lands on S1 at 40°.' },
      ],
      code: {
        language: 'python',
        snippet:
          'import bisect\n\nring = [(40, "S1"), (130, "S2"), (210, "S3"), (310, "S4")]\npoints = [p for p, _ in ring]\n\ndef owner(h):\n    i = bisect.bisect_left(points, h) % len(ring)\n    return ring[i][1]\n\nprint(owner(142))  # S3\nprint(owner(330))  # S1 (wrapped)',
      },
      checkpoint: {
        question: 'Servers sit at 40°, 130°, 210° and 310°. A key hashes to 330°. Which server owns it?',
        options: ['S4 at 310°', 'S1 at 40°', 'S3 at 210°'],
        correctIndex: 1,
        explanation: 'You always walk clockwise. From 330° the next position is 360°=0°, then 40°, which is S1. S4 sits counter-clockwise of the key.',
      },
      keyTakeaway: 'A key belongs to the next live server clockwise on the ring.',
    },
    {
      stepNumber: 3,
      title: 'Smoothing uneven slices with virtual nodes',
      explanation:
        'With only a few servers, random positions can bunch together, so one server owns a huge arc and gets most of the traffic. A server\'s load is proportional to the arc of the ring it owns. Virtual nodes fix this by hashing each physical server to many positions, typically 100 to 200 labels like S1#1, S1#2 and so on. Each server then owns many small arcs scattered around the circle, and by the law of large numbers its total share lands close to 1/N. It also lets you give stronger machines more virtual nodes so they take proportionally more load.',
      example:
        'Apache Cassandra assigns each node many token ranges (vnodes) so adding a node takes small pieces from every existing node instead of one neighbour.',
      workedExample: [
        { label: 'One point each', detail: 'Servers at 10°, 20° and 200°. Arc owned: A = 170°, B = 10°, C = 180° → shares of roughly 47%, 3% and 50%.' },
        { label: 'Many points each', detail: 'Give each of the 3 servers 100 positions. Every server now owns 100 small arcs spread around the ring.' },
        { label: 'Result', detail: 'Each share lands near 33% (1/3) instead of 3% to 50%. A server with 2× the RAM can simply get 200 virtual nodes.' },
      ],
      checkpoint: {
        question: 'Why do virtual nodes make load more even?',
        options: [
          'Each server owns many small arcs, so random gaps average out',
          'They make the hash function run faster',
          'They remove the need for a ring altogether',
        ],
        correctIndex: 0,
        explanation: 'Load follows the owned arc length. Many small random arcs per server sum to close to the fair share. They do not change hash speed or remove the ring.',
      },
      keyTakeaway: 'Virtual nodes smooth load and let stronger hardware carry more.',
    },
    {
      stepNumber: 4,
      title: 'Adding and losing servers, and keeping replicas',
      explanation:
        'When a server joins, it takes over only the keys between its position and the previous server counter-clockwise. Every other key keeps its owner, so the change is roughly 1/N of all keys. When a server dies, its keys simply move clockwise to the next server. For durability, systems copy each key to the next R distinct physical servers clockwise. It matters that they are distinct machines: if two replicas share one machine, losing that machine loses both copies.',
      example:
        'Amazon DynamoDB places each item on its owner and the next servers clockwise, so any single failure still leaves live copies.',
      workedExample: [
        { label: 'Server joins', detail: 'S5 joins at 180°, between S2 (130°) and S3 (210°). Only keys in 130°–180° move from S3 to S5, which is 50° of 360° ≈ 14% of keys.' },
        { label: 'Compare', detail: 'Going from 4 to 5 servers with modulo would have moved about 80% of keys.' },
        { label: 'Replicas (R=3)', detail: 'A key at 142° is stored on S3 (210°), then the next distinct servers clockwise: S4 (310°) and S1 (40°).' },
      ],
      checkpoint: {
        question: 'S5 joins at 180°, between S2 at 130° and S3 at 210°. Which keys move to S5?',
        options: ['Only keys between 130° and 180°', 'Every key on the ring', 'Keys between 180° and 210°'],
        correctIndex: 0,
        explanation: 'Keys in 130°–180° used to walk clockwise to S3 but now meet S5 first. Keys in 180°–210° still reach S3, and all other keys are unaffected.',
      },
      keyTakeaway: 'Only a small neighbouring slice moves, and replicas go to distinct machines.',
    },
  ],
  misconceptions: [
    {
      myth: '“Consistent hashing balances load automatically.”',
      truth: 'Without virtual nodes a small cluster is often badly skewed. It also balances key count, not a single viral key that gets a million requests per second.',
    },
    {
      myth: '“Replicas can go on the next R points on the ring.”',
      truth: 'Skip points owned by a machine you already chose; the R replicas must be on R distinct physical servers.',
    },
    {
      myth: '“No keys move when a server joins.”',
      truth: 'About 1/N of keys move, just far fewer than the ~80% a modulo scheme would move.',
    },
  ],
  commonPitfalls: [
    'Forgetting virtual nodes, which leaves hotspot servers when the cluster is small.',
    'Replicating to the next R virtual nodes instead of R distinct physical servers.',
    'Ignoring hot keys: consistent hashing balances key count, not one viral key.',
  ],
  tradeoffs: {
    useWhen: [
      'Servers are added or removed often (autoscaling caches, sharded databases).',
      'You want to move as little data as possible on a membership change.',
    ],
    avoidWhen: [
      'The cluster size never changes, so plain modulo is simpler and just as good.',
      'You need strict ordered range queries; use range partitioning instead.',
    ],
  },
  cheatSheet: [
    'hash(k) % N remaps about 80% of keys when N goes from 4 to 5; consistent hashing remaps about 1/N.',
    'A key belongs to the next server clockwise; lookups are a binary search, O(log M).',
    'Use 100–200 virtual nodes per server so each share lands near 1/N.',
    'Replicate to R distinct physical servers, not R ring points.',
  ],
  explainItBack:
    'In your own words: why does adding one server to a consistent-hashing cluster move far fewer keys than modulo hashing?',
};

export const DEMO_CONSISTENT_HASHING_QUIZ: ITopicQuiz = {
  questions: [
    {
      id: 'q1',
      scenario:
        'Server S2 suddenly crashes on a 4-server consistent hash ring. What happens to the cached keys currently served by S2?',
      options: [
        'All keys across S1, S3, and S4 are reshuffled randomly.',
        'Only S2’s keys move clockwise to the next live server on the ring.',
        'The entire cache cluster stops responding until S2 comes back online.',
        'S2’s keys are permanently deleted and cannot be routed anywhere.',
      ],
      correctIndex: 1,
      explanation:
        'Because keys walk clockwise to the first live server, only S2’s slice shifts to the next clockwise server—keeping ~75% of cache hits intact.',
    },
    {
      id: 'q2',
      scenario:
        'Your team deploys consistent hashing with 3 physical servers, but one server is getting 65% of all traffic. What is the cleanest fix?',
      options: [
        'Switch back to modulo hashing (`hash(key) % 3`).',
        'Assign multiple Virtual Nodes per physical server around the ring.',
        'Double the size of the hash space to 2⁶⁴.',
        'Reboot the overloaded server every 5 minutes.',
      ],
      correctIndex: 1,
      explanation:
        'Adding 100+ virtual nodes per physical server spreads each server across many slices of the ring, eliminating statistical skew.',
    },
    {
      id: 'q3',
      scenario:
        'You want to store 3 durable copies (R=3) of each key using consistent hashing with virtual nodes. How should you pick the 3 nodes?',
      options: [
        'Pick the next 3 virtual nodes clockwise, even if two belong to the same machine.',
        'Walk clockwise and pick the next 3 distinct physical servers.',
        'Write all 3 copies to the primary server and sync nightly.',
        'Pick 3 random servers on every read and write.',
      ],
      correctIndex: 1,
      explanation:
        'Skipping duplicate virtual nodes owned by the same physical machine ensures all 3 replicas survive a single-server failure.',
    },
  ],
  feynmanPrompt:
    'Explain in 15 seconds (English, Hindi, or Hinglish): Why is Consistent Hashing better than normal modulo hashing when adding a new server?',
  expectedConcepts: [
    'Normal modulo hashing reshuffles almost all keys when server count changes',
    'Hash ring maps servers and keys onto a circle and walks clockwise',
    'Adding or removing a server only moves a small fraction (1/N) of neighboring keys',
  ],
};

/**
 * Pre-cached arcade cabinets for the demo topic so judges feel the Arcade instantly.
 * Keyed by format for `topicRepo.saveGame(slug, level, style, format, game)`.
 */
export const DEMO_CONSISTENT_HASHING_GAMES: Partial<Record<GameFormat, ITopicGame>> = {
  'sort-rush': {
    format: 'sort-rush',
    title: 'Hash Style Showdown',
    timeLimitSec: 75,
    payload: {
      instructions: 'Tap each trait into the hashing scheme it truly belongs to!',
      buckets: [
        { name: 'Modulo Hashing', hint: 'Routes with hash(key) % N — placement tied to server count' },
        { name: 'Consistent Hashing', hint: 'Ring-based routing that survives cluster resizing' },
      ],
      items: [
        {
          term: 'Remaps ~80–95% of keys when a server is added',
          bucket: 'Modulo Hashing',
          explanation: 'The remainder changes for nearly every key the moment N changes.',
        },
        {
          term: 'Remaps only ~K/N neighboring keys on resize',
          bucket: 'Consistent Hashing',
          explanation: 'Only keys between the old and new ring positions shift ownership.',
        },
        {
          term: 'Places servers & keys on one 0 → 2³²−1 ring',
          bucket: 'Consistent Hashing',
          explanation: 'Both live on the same circular space and keys walk clockwise to a server.',
        },
        {
          term: 'Adding a server forces a full cache flush',
          bucket: 'Modulo Hashing',
          explanation: 'Since nearly all keys move, the old cache entries are useless — classic cache stampede.',
        },
        {
          term: 'Uses 100–200 virtual nodes per server',
          bucket: 'Consistent Hashing',
          explanation: 'Virtual nodes spread each server across the ring for even load.',
        },
        {
          term: 'Lookup is a single O(1) remainder calc',
          bucket: 'Modulo Hashing',
          explanation: 'Fast per key — but the mapping is brittle when N changes.',
        },
        {
          term: 'Powers Discord, DynamoDB & Cassandra routing',
          bucket: 'Consistent Hashing',
          explanation: 'Production distributed systems rely on the ring for elastic scaling.',
        },
      ],
    },
  },
  'myth-buster': {
    format: 'myth-buster',
    title: 'Ring Myths Busted',
    timeLimitSec: 100,
    payload: {
      instructions: 'Rapid-fire: FACT or CAP on each consistent hashing statement!',
      statements: [
        {
          claim: 'Adding one server to a consistent hash ring remaps almost every key.',
          isTrue: false,
          explanation: 'Only the keys between the new node and its clockwise neighbor move — roughly K/N.',
        },
        {
          claim: 'Virtual nodes exist to stop one physical server from owning a huge ring slice.',
          isTrue: true,
          explanation: 'Many virtual positions smooth out random clustering on small clusters.',
        },
        {
          claim: 'In modulo hashing, the server count N is part of the key placement math.',
          isTrue: true,
          explanation: 'hash(key) % N means changing N changes almost every placement.',
        },
        {
          claim: 'Consistent hashing lookup requires scanning the whole ring linearly.',
          isTrue: false,
          explanation: 'A sorted array of positions allows binary search in O(log M).',
        },
        {
          claim: 'Discord and Amazon DynamoDB use consistent hashing in production.',
          isTrue: true,
          explanation: 'Both route data with hash rings (with virtual nodes) at massive scale.',
        },
        {
          claim: 'Consistent hashing guarantees zero cache misses when scaling.',
          isTrue: false,
          explanation: 'It minimizes misses (~1/N keys), not eliminates them.',
        },
      ],
    },
  },
};

/**
 * Pre-minted Study Zine comic pages for already-mastered demo topics so the
 * Zine book on the Home Hub is instantly full for judges.
 */
export const DEMO_ZINE_PAGES: { slug: string; zine: IZinePage }[] = [
  {
    slug: 'load-balancers',
    zine: {
      zineTitle: 'The Traffic Cop',
      stripSummary: 'Load Balancers keep a herd of sweaty servers from trampling each other.',
      panels: [
        {
          panelNumber: 1,
          panelTitle: 'Rush Hour',
          visualDirection:
            'Wide shot: a tidal wave of user requests crashing toward one tiny, sweating server.',
          speechBubble: 'HELP. I cannot serve a million people alone!',
          takeawayLine: 'One server = one giant bottleneck.',
        },
        {
          panelNumber: 2,
          panelTitle: 'Enter the Cop',
          visualDirection:
            'A cheerful traffic cop in a yellow jacket steps in with two signal cones.',
          speechBubble: 'Nobody panic — I will split you into neat lanes.',
          takeawayLine: 'The LB spreads requests across servers.',
        },
        {
          panelNumber: 3,
          panelTitle: 'The Playbook',
          visualDirection:
            'The cop flips a chunky manual: Round Robin | Least Connections | IP Hash.',
          speechBubble:
            'Round Robin shares equally; Least Connections sends you to the chilliest server.',
          takeawayLine: 'Algorithms decide who gets which lane.',
        },
        {
          panelNumber: 4,
          panelTitle: 'Health Checks',
          visualDirection: 'One server keels over with X eyes; the cop calmly reroutes its lane.',
          speechBubble: 'Server 3 down? No sweat — its traffic flows to the rest.',
          takeawayLine: 'Dead servers get evicted instantly.',
        },
      ],
    },
  },
  {
    slug: 'rate-limiting',
    zine: {
      zineTitle: 'The Bouncer List',
      stripSummary: 'Rate Limiting is the club bouncer that keeps APIs from getting trampled.',
      panels: [
        {
          panelNumber: 1,
          panelTitle: 'Stampede Night',
          visualDirection: 'A horde of angry bots hammering one tiny API door.',
          speechBubble: 'One more viral launch and the database faints!',
          takeawayLine: 'Unbounded traffic melts backends.',
        },
        {
          panelNumber: 2,
          panelTitle: 'The Bouncer',
          visualDirection: 'A burly bouncer with a stopwatch and a clicker counter at the door.',
          speechBubble: 'Easy — 100 requests per minute per user. That is the rule.',
          takeawayLine: 'Limits cap how often a client may call.',
        },
        {
          panelNumber: 3,
          panelTitle: 'The Buckets',
          visualDirection:
            'The bouncer pours tokens into two hourglass-shaped buckets labeled Token & Leaky.',
          speechBubble: 'Tokens refill over time; spend one to get in, wait when empty.',
          takeawayLine: 'Token bucket bursts; leaky bucket smooths.',
        },
        {
          panelNumber: 4,
          panelTitle: '429: Slow Down',
          visualDirection: 'An angry bot walks away with a glowing 429 stamp on its forehead.',
          speechBubble: 'Too Many Requests — come back in 60 seconds.',
          takeawayLine: "429 is how APIs say 'not so fast'.",
        },
      ],
    },
  },
];
