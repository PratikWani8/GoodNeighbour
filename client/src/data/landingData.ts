export interface ImpactStat {
  id: string;
  label: string;
  sampleValue: number;
  suffix: string;
  note: string;
}

export const IMPACT_STATS: ImpactStat[] = [
  {
    id: 'members',
    label: 'Community Members',
    sampleValue: 1250,
    suffix: '+',
    note: 'Sample target projection',
  },
  {
    id: 'requests',
    label: 'Help Requests Completed',
    sampleValue: 840,
    suffix: '+',
    note: 'Illustrative benchmark',
  },
  {
    id: 'volunteers',
    label: 'Active Volunteers',
    sampleValue: 320,
    suffix: '+',
    note: 'Sample neighbourhood pool',
  },
  {
    id: 'resources',
    label: 'Resources Shared',
    sampleValue: 590,
    suffix: '+',
    note: 'Tools, books & gear',
  },
];

export interface ProblemPoint {
  id: string;
  title: string;
  description: string;
  scenario: string;
}

export const PROBLEM_POINTS: ProblemPoint[] = [
  {
    id: 'discover',
    title: 'Help is hard to discover.',
    description:
      'Everyday needs from tutoring to carrying heavy groceries-get buried in noisy group chats or never shared at all.',
    scenario: 'A parent searches for quick homework help while a retired teacher lives two streets away.',
  },
  {
    id: 'resources',
    title: 'Useful resources go unused.',
    description:
      'Power drills, ladders, textbooks, and strollers sit idle in closets while neighbours nearby buy duplicates.',
    scenario: 'A neighbour buys a tool for a 20-minute shelf repair when three exist on the same block.',
  },
  {
    id: 'fragmented',
    title: 'Community connections remain fragmented.',
    description:
      'People want to contribute locally, but lack a trusted, respectful way to find compatible neighbours nearby.',
    scenario: 'Willing volunteers wait for an opportunity without knowing who needs support or when.',
  },
];

export interface TimelineStep {
  stepNumber: string;
  title: string;
  description: string;
  detail: string;
  accentLabel: string;
}

export const HOW_IT_WORKS_STEPS: TimelineStep[] = [
  {
    stepNumber: '01',
    title: 'Ask for Help',
    description:
      'Post a request with your needs, category, preferred time, and approximate location.',
    detail: 'Exact street addresses stay private until you choose to connect.',
    accentLabel: '2-minute post',
  },
  {
    stepNumber: '02',
    title: 'Find the Right Neighbour',
    description:
      'AI recommends suitable volunteers based on skills, availability, distance, and language compatibility.',
    detail: 'Multi-factor matching prioritizes fit, not just raw proximity.',
    accentLabel: 'Smart matching',
  },
  {
    stepNumber: '03',
    title: 'Connect and Collaborate',
    description:
      'Connect with a volunteer and coordinate the assistance in a safe, respectful thread.',
    detail: 'Confirm timing, preferences, and pickup or meet-up details.',
    accentLabel: 'Private coordination',
  },
  {
    stepNumber: '04',
    title: 'Make an Impact',
    description:
      'Complete the request and help build a stronger, more connected community around you.',
    detail: 'Leave thoughtful appreciation and strengthen neighbourhood trust.',
    accentLabel: 'Shared goodwill',
  },
];

export interface VolunteerDemoMatch {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  role: string;
  skills: string[];
  availability: string;
  distance: string;
  languages: string[];
  matchScore: number;
  isTopRecommendation?: boolean;
  matchExplanation: string;
  factors: {
    skillFit: string;
    scheduleFit: string;
    languageFit: string;
  };
}

export const DEMO_HELP_REQUEST = {
  category: 'Education & Tutoring',
  title: '"I need someone who can help my child with mathematics."',
  details: 'Grade 7 algebra & fractions · Weekday afternoons (4–6 PM) · Hindi or English preferred',
  approximateArea: 'Oakridge Neighbourhood (approx. 1.2 km radius)',
};

export const VOLUNTEER_DEMO_MATCHES: VolunteerDemoMatch[] = [
  {
    id: 'priya',
    name: 'Priya Nair',
    initials: 'PN',
    avatarBg: 'bg-[#FF671A]',
    role: 'Former High School Math Tutor',
    skills: ['Grade 6–10 Math', 'Algebra', 'Patient Coaching'],
    availability: 'Weekdays 4:00 – 6:30 PM',
    distance: '~450 m away',
    languages: ['English', 'Hindi', 'Malayalam'],
    matchScore: 96,
    isTopRecommendation: true,
    matchExplanation:
      'Recommended first because her Grade 6–10 Algebra skills, 4-6 PM weekday window, and English/Hindi fluency align directly with the request even though another neighbour is slightly closer.',
    factors: {
      skillFit: 'Exact match (Algebra & Fractions)',
      scheduleFit: 'Overlaps 4:00–6:00 PM',
      languageFit: 'English + Hindi',
    },
  },
  {
    id: 'daniel',
    name: 'Daniel Okafor',
    initials: 'DO',
    avatarBg: 'bg-[#171717]',
    role: 'Civil Engineer & STEM Mentor',
    skills: ['Applied Math', 'Geometry', 'Homework Help'],
    availability: 'Tue & Thu 5:00 – 7:00 PM',
    distance: '~300 m away',
    languages: ['English'],
    matchScore: 84,
    matchExplanation:
      'Closest in distance (~300 m) with strong math mentorship, ranked second because his availability covers Tuesday and Thursday evenings only and English-only.',
    factors: {
      skillFit: 'Strong STEM foundation',
      scheduleFit: 'Tue/Thu from 5:00 PM',
      languageFit: 'English',
    },
  },
  {
    id: 'meera',
    name: 'Meera Kulkarni',
    initials: 'MK',
    avatarBg: 'bg-[#D95514]',
    role: 'University Applied Stats Student',
    skills: ['Middle School Math', 'Exam Prep', 'Study Habits'],
    availability: 'Mon, Wed & Sat Afternoons',
    distance: '~850 m away',
    languages: ['English', 'Hindi', 'Marathi'],
    matchScore: 81,
    matchExplanation:
      'Strong bilingual fit (English & Hindi) and middle-school tutoring experience, slightly farther walk (~850 m) with Monday/Wednesday afternoon slots.',
    factors: {
      skillFit: 'Middle School Math',
      scheduleFit: 'Mon & Wed Afternoons',
      languageFit: 'English + Hindi',
    },
  },
];

export interface CommunityStory {
  id: string;
  tag: string;
  title: string;
  summary: string;
  outcome: string;
  image: string;
  imageAlt: string;
  participants: string;
}

export const COMMUNITY_STORIES: CommunityStory[] = [
  {
    id: 'math-help',
    tag: 'Illustrative Story · Learning Support',
    title: 'After-school algebra confidence, two blocks from home.',
    summary:
      'When a busy parent posted a request for Grade 7 fraction and algebra help in English or Hindi, GoodNeighbour surfaced a retired math teacher three minutes away who had open Tuesday afternoons.',
    outcome: 'Two calm 45-minute sessions turned frustration into test-day readiness.',
    image: '/images/story-math.jpg',
    imageAlt: 'Illustration of a friendly neighbour tutoring a student in mathematics at a sunlit table',
    participants: 'Student & Retired Math Tutor',
  },
  {
    id: 'tool-lending',
    tag: 'Illustrative Story · Resource Sharing',
    title: 'A shared cordless drill instead of another unused purchase.',
    summary:
      'Needing to anchor heavy bookshelves before moving in, a new resident checked the local resource map and borrowed a cordless drill and stud finder from a neighbour across the street.',
    outcome: 'Returned the same evening with fresh sourdoughsaving money and clutter.',
    image: '/images/story-tools.jpg',
    imageAlt: 'Illustration of neighbours on a porch sharing a wooden toolbox and cordless drill',
    participants: 'New Resident & DIY Neighbour',
  },
  {
    id: 'cleanup-drive',
    tag: 'Illustrative Story · Community Event',
    title: 'Saturday morning pocket-park refresh powered by twelve locals.',
    summary:
      'One resident created a weekend cleanup event for an overgrown corner lot. Neighbours brought spare garden gloves, compost bags, and seedlings coordinated right in the event thread.',
    outcome: 'Twelve neighbours transformed the corner into a welcoming shaded bench spot.',
    image: '/images/story-cleanup.jpg',
    imageAlt: 'Illustration of diverse neighbours cleaning up and planting flowers in a local pocket park',
    participants: '12 Local Volunteers',
  },
];
