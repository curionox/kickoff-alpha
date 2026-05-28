export type Team = {
  name: string
  code: string
  color: string
  agent: string
  thesis: string
  confidence: number
}

export type Market = {
  id: string
  title: string
  description: string
  contractAddress?: string
  yesPrice: number
  noPrice: number
  liquidity: number
  volume: number
  status: 'live' | 'settled'
  tag: string
}

export type MatchRoom = {
  id: string
  kickoff: string
  stage: string
  venue: string
  teams: {
    home: Team
    away: Team
  }
  markets: Market[]
}

export type PositionSide = 'YES' | 'NO'

export type Position = {
  id: string
  matchId: string
  marketId: string
  marketTitle: string
  side: PositionSide
  amount: number
  shares: number
  txHash: string
  settled: boolean
  won?: boolean
  claimTxHash?: string
}

export type WalletState = {
  address: string
  chainId: string
  connectedWith: 'OKX Wallet' | 'Injected Wallet' | 'Demo Wallet'
}
