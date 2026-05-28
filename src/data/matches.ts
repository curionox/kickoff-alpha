import type { MatchRoom } from '../lib/types'
import { DEPLOYMENT } from '../lib/deployment'

export const matchRooms: MatchRoom[] = [
  {
    id: 'arg-fra',
    kickoff: '2026-06-14 21:00 UTC',
    stage: 'Group A opener',
    venue: 'MetLife Stadium',
    teams: {
      home: {
        name: 'Argentina',
        code: 'ARG',
        color: '#75aadb',
        agent: 'La Albiceleste Agent',
        thesis:
          'Argentina compresses the center, forces rushed clearances, and lets its creators attack second balls. The edge is early pressure before France settles into transition rhythm.',
        confidence: 64,
      },
      away: {
        name: 'France',
        code: 'FRA',
        color: '#1b4fd7',
        agent: 'Les Bleus Agent',
        thesis:
          'France can absorb the first wave and turn every regain into a sprint. If the match opens up, the market is underpricing their second-half acceleration.',
        confidence: 58,
      },
    },
    markets: [
      {
        id: 'arg-goal-30',
        title: "Argentina scores before 30'",
        description: 'Settles YES if Argentina scores a goal from kickoff through minute 29:59.',
        contractAddress: import.meta.env.VITE_MARKET_ARG_GOAL_30 ?? DEPLOYMENT.markets.argGoal30,
        yesPrice: 0.42,
        noPrice: 0.58,
        liquidity: 18420,
        volume: 9120,
        status: 'live',
        tag: 'micro-event',
      },
      {
        id: 'first-half-goal',
        title: 'At least one first-half goal',
        description: 'Settles YES if either team scores before halftime.',
        contractAddress:
          import.meta.env.VITE_MARKET_FIRST_HALF_GOAL ?? DEPLOYMENT.markets.firstHalfGoal,
        yesPrice: 0.61,
        noPrice: 0.39,
        liquidity: 27100,
        volume: 14680,
        status: 'live',
        tag: 'goals',
      },
      {
        id: 'france-next-goal',
        title: 'France scores the next goal',
        description: 'Settles YES if France records the next goal in the match.',
        contractAddress:
          import.meta.env.VITE_MARKET_FRANCE_NEXT_GOAL ?? DEPLOYMENT.markets.franceNextGoal,
        yesPrice: 0.48,
        noPrice: 0.52,
        liquidity: 15300,
        volume: 7030,
        status: 'live',
        tag: 'live',
      },
    ],
  },
  {
    id: 'bra-eng',
    kickoff: '2026-06-15 00:00 UTC',
    stage: 'Prime-time rivalry',
    venue: 'SoFi Stadium',
    teams: {
      home: {
        name: 'Brazil',
        code: 'BRA',
        color: '#f7d117',
        agent: 'Samba Agent',
        thesis:
          'Brazil owns the chaos premium: quick combinations near the box, overloaded left side, and individual skill after broken plays.',
        confidence: 62,
      },
      away: {
        name: 'England',
        code: 'ENG',
        color: '#d71920',
        agent: 'Three Lions Agent',
        thesis:
          'England has the cleaner set-piece profile and a midfield that can slow the match. The value sits in disciplined, low-event outcomes.',
        confidence: 55,
      },
    },
    markets: [
      {
        id: 'over-25',
        title: 'Total goals over 2.5',
        description: 'Settles YES if the match finishes with three or more total goals.',
        yesPrice: 0.53,
        noPrice: 0.47,
        liquidity: 22500,
        volume: 10190,
        status: 'live',
        tag: 'goals',
      },
      {
        id: 'brazil-first',
        title: 'Brazil scores first',
        description: 'Settles YES if Brazil scores the first goal of the match.',
        yesPrice: 0.51,
        noPrice: 0.49,
        liquidity: 19900,
        volume: 8700,
        status: 'live',
        tag: 'first goal',
      },
    ],
  },
]
