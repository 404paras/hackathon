import type { ITopicBrief, ITopicDeepDive, ITopicQuiz, IUser } from '../types/domain.js';
import { getTodayDateString } from '../utils/date.js';

export const DEMO_EMAIL = 'aarav.demo@brainarcade.app';

export function buildDemoUserSeed(): Omit<IUser, 'id' | 'createdAt'> {
  const today = getTodayDateString();
  // Set lastActiveDate to yesterday so completing today's demo quiz bumps streak from 6 -> 7!
  const yesterday = new Date(Date.now() + 5.5 * 3600 * 1000 - 86400 * 1000)
    .toISOString()
    .slice(0, 10);

  return {
    name: 'Aarav Sharma',
    email: DEMO_EMAIL,
    isDemo: true,
    fieldOfStudy: 'Computer Science — System Design',
    level: 'intermediate',
    goal: 'Crack backend & system design interviews',
    preferredLang: 'en-IN',
    streakCount: 6,
    lastActiveDate: yesterday,
    totalXp: 420,
    dailySparkTitle: 'Consistent Hashing',
    dailySparkTeaser:
      'Why adding one new server breaks naive modulo hashing — and the circular ring trick used by Discord & Spotify.',
    dailySparkDate: today,
  };
}

export const DEMO_MASTERED_TOPICS = [
  {
    topicSlug: 'load-balancers',
    topicTitle: 'Load Balancers',
    mcqScore: 3,
    mcqTotal: 3,
    voiceScore: 8.8,
    xpEarned: 125,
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
  },
] as const;

export const DEMO_CONSISTENT_HASHING_BRIEF: ITopicBrief = {
  subtitle: 'How Discord & Amazon scale servers without wiping out 90% of their cache',
  estimatedSeconds: 60,
  analogyTitle: 'The Circular Dinner Table',
  analogy:
    'Imagine a circular dinner table with 4 servers seated around it. Every incoming user request lands on the table edge and walks clockwise until it meets the very first server chair. When a 5th server pulls up a chair, only the guests sitting right before that new chair shift over—everyone else stays untouched!',
  diagram: {
    layout: 'cycle',
    caption: 'Tap any node to trace how keys walk clockwise on the Hash Ring (0 → 2³² − 1)',
    nodes: [
      {
        id: 'req',
        label: 'Incoming Key',
        detail: 'A user ID or cache key (e.g., "user:404") is passed through a fast hash function like MurmurHash.',
        role: 'start',
      },
      {
        id: 'ring',
        label: 'Hash Ring',
        detail: 'Both keys and server IDs are mapped onto the same circular space from 0 to 2³² − 1.',
        role: 'process',
      },
      {
        id: 'walk',
        label: 'Walk Clockwise',
        detail: 'From the key’s position on the ring, move clockwise until you hit the first live server node.',
        role: 'highlight',
      },
      {
        id: 'vnode',
        label: 'Virtual Nodes',
        detail: 'Each physical server gets multiple points around the ring so traffic stays evenly balanced.',
        role: 'process',
      },
      {
        id: 'hit',
        label: 'Minimal Reshuffle',
        detail: 'Adding or losing a server moves only ~1/N keys instead of flushing the entire cluster cache!',
        role: 'outcome',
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
  steps: [
    {
      stepNumber: 1,
      title: 'Why Naive Modulo Hashing Breaks at Scale',
      explanation:
        'When you route keys with `hash(key) % N`, the server assignment depends directly on `N`. If `N` changes from 4 to 5 (scaling up) or 4 to 3 (a crash), almost every key evaluates to a different remainder.',
      example:
        'Key hash 14 with N=4 goes to Server 2 (14 % 4 = 2). Add 1 server (N=5) and 14 % 5 = 4 — cache miss! Multiply that by 10 million keys and your database melts.',
      keyTakeaway: 'Never tie key placement directly to the total server count N.',
    },
    {
      stepNumber: 2,
      title: 'Placing Both Servers & Keys on One Ring',
      explanation:
        'Consistent hashing hashes server IPs and data keys into the same integer ring (0 to 2³² − 1). Using binary search on a sorted list of server hashes, finding the first server clockwise takes only O(log M) time.',
      example:
        'Servers sit at positions 100, 500, and 900. A key hashing to 320 walks clockwise and lands on Server 500. A key at 950 wraps around 0 and lands on Server 100.',
      keyTakeaway: 'Keys always belong to the next live server clockwise on the ring.',
    },
    {
      stepNumber: 3,
      title: 'Solving Uneven Slices with Virtual Nodes',
      explanation:
        'With only 3 physical servers, random hashes can cluster together, leaving one server holding 70% of the ring. Virtual nodes fix this by placing 50–200 hashed replicas of each physical server all around the circle.',
      example:
        'Server A becomes A#1, A#2, ... A#100 spread across the ring. Stronger hardware (2× RAM) can simply be given 200 virtual nodes instead of 100!',
      keyTakeaway: 'Virtual nodes smooth load distribution and support heterogeneous hardware.',
    },
    {
      stepNumber: 4,
      title: 'Handling Crashes & Replication Gracefully',
      explanation:
        'When Server B dies, its keys automatically walk clockwise to the next virtual node owned by a different physical server. For durability, systems store replicas on the next R distinct physical servers clockwise.',
      example:
        'With replication factor R=3, DynamoDB writes every key to its primary clockwise server plus the next 2 unique physical servers on the ring.',
      keyTakeaway: 'Consistent hashing powers both cache routing and fault-tolerant replication.',
    },
  ],
  commonPitfalls: [
    'Forgetting virtual nodes — leads to severe hotspot servers when cluster size is small.',
    'Replicating to the next R virtual nodes instead of R *distinct physical* servers (risks storing 2 copies on the same machine).',
    'Ignoring celebrity/hot keys — consistent hashing balances key count, not a single viral key getting 1M req/sec.',
  ],
  cheatSheet: [
    'Naive `hash(k) % N` remaps ~80–95% of keys on resize; Consistent Hashing remaps only `K / N`.',
    'Lookup time complexity: `O(log(servers × vnodes))` via binary search on a sorted ring.',
    'Always use Virtual Nodes (typically 100–200 per server) for uniform variance.',
    'Used in Amazon DynamoDB, Apache Cassandra, Discord, and Akamai CDN.',
  ],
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
