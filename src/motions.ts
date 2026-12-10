import type { Motion } from "./game.ts";

export const motions: Motion[] = [
  {
    id: "workweek", category: "Work",
    title: "The four-day workweek should be the default.",
    angles: [
      {
        keywords: ["time", "rest", "burnout", "fatigue", "recovery"],
        argument: {
          agree: "An extra day off gives people time to recover. Teams can protect useful work by cutting low-value meetings before asking people to work faster.",
          disagree: "A shorter schedule can compress the same workload into longer days. Reducing workload directly is a better answer to fatigue.",
        },
      },
      {
        keywords: ["coverage", "staff", "customers", "shifts", "availability"],
        argument: {
          agree: "Coverage can come from staggered shifts. The team can stay available across five days while each person works four.",
          disagree: "Staggered shifts only solve coverage if enough people are trained for each role. Small teams may have to add staff just to keep service steady.",
        },
      },
      {
        keywords: ["output", "pay", "cost", "productivity", "hours"],
        argument: {
          agree: "A four-day default lets teams measure output instead of hours. Employers can keep exceptions where the job genuinely requires more coverage.",
          disagree: "Some jobs deliver value through hours of availability. A default that works for project teams can raise costs in a shop or care setting.",
        },
      },
    ],
  },
  {
    id: "phones", category: "Education",
    title: "Schools should ban phones during class.",
    angles: [
      {
        keywords: ["attention", "notifications", "focus", "distraction", "learning"],
        argument: {
          agree: "Putting phones away gives the class a common attention baseline. A single notification can distract the people around its owner too.",
          disagree: "A class can require silent phones and enforce misuse directly. A blanket ban also removes tools students can use for learning.",
        },
      },
      {
        keywords: ["access", "tools", "translation", "help", "device"],
        argument: {
          agree: "Schools can make explicit exceptions for translation and accessibility. The default still saves teachers from negotiating every ordinary use.",
          disagree: "An exception process can make students disclose why they need a tool. Planned use of phones lets everyone access the same support.",
        },
      },
      {
        keywords: ["emergency", "parents", "family", "contact", "safety"],
        argument: {
          agree: "Families can reach a classroom through the school office. Phones can stay nearby for a teacher to release during an emergency.",
          disagree: "During an emergency, a single office line can become a bottleneck. Keeping phones silent and within reach preserves a direct way to contact family.",
        },
      },
    ],
  },
  {
    id: "feeds", category: "Technology",
    title: "Social feeds should default to chronological order.",
    angles: [
      {
        keywords: ["control", "attention", "engagement", "choice", "ranking"],
        argument: {
          agree: "Time order gives users a predictable way to see what they follow. They can switch to ranking when they want recommendations.",
          disagree: "A ranking system can prioritize posts people actually want. Time order hands control to the accounts that happen to post most often.",
        },
      },
      {
        keywords: ["discovery", "creators", "reach", "recommendations", "audience"],
        argument: {
          agree: "Discovery can live in a separate tab. People can explore new creators while keeping their main feed legible.",
          disagree: "A separate discovery tab makes new creators easy to miss. Relevant recommendations in the main feed give them a chance to reach an audience.",
        },
      },
      {
        keywords: ["news", "time", "events", "updates", "posts"],
        argument: {
          agree: "For live events, time order makes successive updates easier to follow. Ranking can put yesterday's reaction above today's correction.",
          disagree: "Time order can bury an important update under a flood of new posts. Ranking can keep a useful summary visible.",
        },
      },
    ],
  },
];
