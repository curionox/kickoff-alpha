import { useMemo, useState, type CSSProperties } from 'react'
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronRight,
  Coins,
  ExternalLink,
  Goal,
  Radio,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react'
import './App.css'
import { matchRooms } from './data/matches'
import type { Market, Position, PositionSide, WalletState } from './lib/types'
import { connectWallet, shortAddress, switchToXLayer, XLAYER_MAINNET } from './lib/xlayer'
import {
  buyOnChainShares,
  claimOnChainMarket,
  DEFAULT_STAKE_OKB,
  hasOnChainMarket,
  resolveOnChainMarket,
} from './lib/contracts'
import { DEPLOYMENT } from './lib/deployment'

const FACTORY_ADDRESS = import.meta.env.VITE_KICKOFF_FACTORY_ADDRESS ?? DEPLOYMENT.factoryAddress

function formatUsd(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

function teamStyle(color: string) {
  return { '--team': color } as CSSProperties
}

function App() {
  const [selectedRoomId, setSelectedRoomId] = useState(matchRooms[0].id)
  const [isRoomOpen, setIsRoomOpen] = useState(false)
  const [analysisReady, setAnalysisReady] = useState(false)
  const [wallet, setWallet] = useState<WalletState | null>(null)
  const [positions, setPositions] = useState<Position[]>([])
  const [toast, setToast] = useState('Demo ready: connect OKX Wallet or use the on-chain simulator.')

  const selectedRoom = useMemo(
    () => matchRooms.find((room) => room.id === selectedRoomId) ?? matchRooms[0],
    [selectedRoomId],
  )

  const portfolioValue = positions.reduce((sum, position) => sum + position.amount, 0)
  const openPositions = positions.filter((position) => !position.settled).length
  const wonPositions = positions.filter((position) => position.won).length
  const featuredMarket = selectedRoom.markets[0]

  async function handleConnect() {
    try {
      const connected = await connectWallet()
      setWallet(connected)
      setToast(`Connected ${shortAddress(connected.address)} via ${connected.connectedWith}.`)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  async function handleSwitchNetwork() {
    try {
      await switchToXLayer()
      setWallet((current) =>
        current ? { ...current, chainId: XLAYER_MAINNET.chainId } : current,
      )
      setToast('Wallet switched to X Layer. You are ready to trade.')
    } catch (error) {
      setToast(`Network switch failed: ${(error as Error).message}`)
    }
  }

  function useDemoWallet() {
    setWallet({
      address: '0x7e57dE0000000000000000000000000000FIFA26',
      chainId: XLAYER_MAINNET.chainId,
      connectedWith: 'Demo Wallet',
    })
    setToast('Demo wallet loaded on X Layer. Transactions will be simulated in the UI.')
  }

  function enterRoom(roomId: string) {
    setSelectedRoomId(roomId)
    setIsRoomOpen(true)
    setAnalysisReady(false)
    setToast('Match room opened. Run the agent analysis to generate the trading plan.')
    window.setTimeout(() => document.getElementById('match-room')?.scrollIntoView({ behavior: 'smooth' }), 0)
  }

  function runAgentAnalysis() {
    setAnalysisReady(true)
    setToast(
      `${selectedRoom.teams.home.agent} and ${selectedRoom.teams.away.agent} generated a pre-kickoff market read.`,
    )
  }

  async function buyShares(market: Market, side: PositionSide) {
    if (!wallet) {
      setToast('Connect OKX Wallet before placing an on-chain bet.')
      return
    }

    if (wallet.connectedWith === 'Demo Wallet') {
      setToast('Demo wallet cannot sign real X Layer transactions. Connect OKX Wallet.')
      return
    }

    if (!hasOnChainMarket(market)) {
      setToast(`Market "${market.title}" has no deployed contract address yet.`)
      return
    }

    const price = side === 'YES' ? market.yesPrice : market.noPrice
    const amount = Number(DEFAULT_STAKE_OKB)
    const shares = Number((amount / price).toFixed(2))

    try {
      setToast(`Signing ${side} bet on X Layer...`)
      const tx = await buyOnChainShares(market, side)

      setPositions((current) => [
        {
          id: crypto.randomUUID(),
          matchId: selectedRoom.id,
          marketId: market.id,
          marketTitle: market.title,
          side,
          amount,
          shares,
          txHash: tx.hash,
          settled: false,
        },
        ...current,
      ])
      setToast(`On-chain bet confirmed in block ${tx.blockNumber}: ${tx.hash}`)
    } catch (error) {
      setToast(`Bet failed: ${(error as Error).message}`)
    }
  }

  async function settleLatest() {
    const firstOpen = positions.find((position) => !position.settled)
    if (!firstOpen) {
      setToast('No open position to settle.')
      return
    }

    const market = selectedRoom.markets.find((item) => item.id === firstOpen.marketId)
    if (!market) {
      setToast('Could not find the market for the latest position.')
      return
    }

    try {
      setToast('Sending oracle settlement transaction on X Layer...')
      const txHash = await resolveOnChainMarket(market, firstOpen.side === 'YES')
      setToast(`Market settled on X Layer: ${txHash}`)
    } catch (error) {
      setToast(`Settlement failed: ${(error as Error).message}`)
      return
    }

    setPositions((current) => {
      return current.map((position) =>
        position.id === firstOpen.id
          ? { ...position, settled: true, won: position.side === 'YES' }
          : position,
      )
    })
  }

  async function claimPosition(position: Position) {
    const market = selectedRoom.markets.find((item) => item.id === position.marketId)
    if (!market) {
      setToast('Could not find market for this claim.')
      return
    }

    try {
      setToast('Claiming payout on X Layer...')
      const txHash = await claimOnChainMarket(market)
      setPositions((current) =>
        current.map((item) =>
          item.id === position.id ? { ...item, claimTxHash: txHash } : item,
        ),
      )
      setToast(`Claim confirmed on X Layer: ${txHash}`)
    } catch (error) {
      setToast(`Claim failed: ${(error as Error).message}`)
    }
  }

  function shareToX() {
    const latest = positions[0]
    const text = latest
      ? `Before the whistle, I backed ${latest.side} on "${latest.marketTitle}" with Kickoff Alpha on X Layer.`
      : 'Before the whistle, the market is already live. I am trading World Cup predictions on Kickoff Alpha, built on X Layer.'
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <main>
      <nav className="topbar">
        <a className="brand" href="#top" aria-label="Kickoff Alpha home">
          <span className="brand-mark">
            <Goal size={19} />
          </span>
          <span>Kickoff Alpha</span>
        </a>
        <div className="topbar-actions">
          <a href="https://web3.okx.com/zh-hans/xlayer" target="_blank" rel="noreferrer">
            X Layer <ExternalLink size={14} />
          </a>
          <a href="https://web3.okx.com/zh-hans/onchainos" target="_blank" rel="noreferrer">
            OnchainOS <ExternalLink size={14} />
          </a>
          {wallet ? (
            <button className="wallet-chip" type="button" onClick={handleSwitchNetwork}>
              <Wallet size={16} />
              {shortAddress(wallet.address)}
              <span>{wallet.chainId === XLAYER_MAINNET.chainId ? 'X Layer' : 'Switch'}</span>
            </button>
          ) : (
            <>
              <button type="button" onClick={handleConnect}>
                <Wallet size={16} />
                Connect OKX
              </button>
              <button className="ghost" type="button" onClick={useDemoWallet}>
                Demo
              </button>
            </>
          )}
        </div>
      </nav>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow">
            <Radio size={16} />
            World Cup prediction markets on X Layer
          </div>
          <h1>Before the whistle, the market is already live.</h1>
          <p>
            AI team agents publish match theses, fans trade micro-events on-chain, and
            every correct call becomes social proof for the next kickoff.
          </p>
          <div className="hero-actions">
            <button type="button" onClick={() => enterRoom(selectedRoom.id)}>
              Enter match room <ChevronRight size={17} />
            </button>
            <button className="secondary" type="button" onClick={shareToX}>
              <Share2 size={17} /> Share match room
            </button>
          </div>
        </div>
        <div className="hero-panel" aria-label="Live demo status">
          <div className="panel-head">
            <span>Build X Demo</span>
            <BadgeCheck size={18} />
          </div>
          <div className="score-line">
            <strong>{selectedRoom.teams.home.code}</strong>
            <span>vs</span>
            <strong>{selectedRoom.teams.away.code}</strong>
          </div>
          <div className="metric-grid">
            <div>
              <span>Pool liquidity</span>
              <strong>{formatUsd(selectedRoom.markets.reduce((sum, m) => sum + m.liquidity, 0))}</strong>
            </div>
            <div>
              <span>Volume</span>
              <strong>{formatUsd(selectedRoom.markets.reduce((sum, m) => sum + m.volume, 0))}</strong>
            </div>
            <div>
              <span>Your stake</span>
              <strong>{formatUsd(portfolioValue)}</strong>
            </div>
            <div>
              <span>Open calls</span>
              <strong>{openPositions}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="match-tabs" aria-label="Match rooms">
        {matchRooms.map((room) => (
          <button
            className={room.id === selectedRoom.id ? 'active' : ''}
            key={room.id}
            type="button"
            onClick={() => {
              setSelectedRoomId(room.id)
              setAnalysisReady(false)
            }}
          >
            <span>{room.teams.home.code}</span>
            <em>vs</em>
            <span>{room.teams.away.code}</span>
          </button>
        ))}
      </section>

      {!isRoomOpen && (
        <section className="lobby-grid" aria-label="Available match rooms">
          {matchRooms.map((room) => (
            <article className="lobby-card" key={room.id}>
              <div className="lobby-score">
                <strong>{room.teams.home.code}</strong>
                <span>vs</span>
                <strong>{room.teams.away.code}</strong>
              </div>
              <p>
                {room.stage} · {room.venue}
              </p>
              <div className="lobby-meta">
                <span>{room.markets.length} live markets</span>
                <span>{room.kickoff}</span>
              </div>
              <button type="button" onClick={() => enterRoom(room.id)}>
                Enter room <ChevronRight size={17} />
              </button>
            </article>
          ))}
        </section>
      )}

      {isRoomOpen && (
      <section className="room-layout" id="match-room">
        <div className="room-main">
          <div className="section-title">
            <span>
              {selectedRoom.stage} · {selectedRoom.kickoff}
            </span>
            <h2>
              {selectedRoom.teams.home.name} vs {selectedRoom.teams.away.name}
            </h2>
          </div>

          <section className="analysis-console">
            <div>
              <span className="console-kicker">
                <Bot size={16} /> Agent analysis room
              </span>
              <h3>Run the pre-kickoff model before trading.</h3>
              <p>
                The agents compare lineup pressure, market odds, momentum windows, and fan
                sentiment, then select the market with the clearest demo edge.
              </p>
            </div>
            <button type="button" onClick={runAgentAnalysis}>
              <Sparkles size={17} /> Run agent analysis
            </button>
          </section>

          {analysisReady && (
            <section className="analysis-report" aria-label="Agent analysis result">
              <div className="report-main">
                <div className="section-title compact">
                  <span>AI output</span>
                  <h2>Trading read</h2>
                </div>
                <div className="report-grid">
                  <div>
                    <span>Best market</span>
                    <strong>{featuredMarket.title}</strong>
                  </div>
                  <div>
                    <span>Suggested side</span>
                    <strong>YES @ {(featuredMarket.yesPrice * 100).toFixed(0)}c</strong>
                  </div>
                  <div>
                    <span>Edge logic</span>
                    <strong>Early pressure window</strong>
                  </div>
                  <div>
                    <span>Risk</span>
                    <strong>Low block slows tempo</strong>
                  </div>
                </div>
                <p>
                  Combined view: {selectedRoom.teams.home.agent} sees a stronger first-wave
                  pressure setup, while {selectedRoom.teams.away.agent} flags transition risk.
                  The cleanest on-chain expression is a small YES position on the first
                  micro-event, then sharing the call to recruit the fan side.
                </p>
                <button type="button" onClick={() => buyShares(featuredMarket, 'YES')}>
                  Trade agent pick <BarChart3 size={17} />
                </button>
              </div>
              <div className="report-steps">
                <strong>Agent pipeline</strong>
                <ol>
                  <li>Parse team narratives and kickoff context</li>
                  <li>Score markets by attention and settlement clarity</li>
                  <li>Generate side recommendation and X copy</li>
                  <li>Route the trade to X Layer wallet flow</li>
                </ol>
              </div>
            </section>
          )}

          <div className="agent-grid">
            {[selectedRoom.teams.home, selectedRoom.teams.away].map((team) => (
              <article className="agent-card" key={team.code} style={teamStyle(team.color)}>
                <div className="agent-top">
                  <span className="agent-orb">
                    <Bot size={18} />
                  </span>
                  <div>
                    <strong>{team.agent}</strong>
                    <span>{team.confidence}% conviction</span>
                  </div>
                </div>
                <p>{team.thesis}</p>
              </article>
            ))}
          </div>

          <div className="market-grid">
            {selectedRoom.markets.map((market) => (
              <article className="market-card" key={market.id}>
                <div className="market-head">
                  <span>{market.tag}</span>
                  <strong>{market.status}</strong>
                </div>
                <h3>{market.title}</h3>
                <p>{market.description}</p>
                <div className="market-stats">
                  <span>Liquidity {formatUsd(market.liquidity)}</span>
                  <span>Volume {formatUsd(market.volume)}</span>
                </div>
                <div className="trade-row">
                  <button type="button" onClick={() => buyShares(market, 'YES')}>
                    YES {(market.yesPrice * 100).toFixed(0)}c
                  </button>
                  <button className="no" type="button" onClick={() => buyShares(market, 'NO')}>
                    NO {(market.noPrice * 100).toFixed(0)}c
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="side-panel">
          <div className="side-card">
            <div className="section-title compact">
              <span>On-chain rail</span>
              <h2>X Layer demo</h2>
            </div>
            <ul className="rail-list">
              <li>
                <ShieldCheck size={18} />
                <span>Factory</span>
                <strong>{FACTORY_ADDRESS}</strong>
              </li>
              <li>
                <Coins size={18} />
                <span>Currency</span>
                <strong>{DEFAULT_STAKE_OKB} OKB stake</strong>
              </li>
              <li>
                <Sparkles size={18} />
                <span>Settlement</span>
                <strong>Admin oracle for MVP</strong>
              </li>
            </ul>
            <button className="full" type="button" onClick={settleLatest}>
              <CheckCircle2 size={17} /> Settle latest market
            </button>
          </div>

          <div className="side-card">
            <div className="section-title compact">
              <span>Portfolio</span>
              <h2>Your calls</h2>
            </div>
            {positions.length === 0 ? (
              <div className="empty-state">
                <Activity size={22} />
                <p>No positions yet. Buy a YES or NO share to generate an X Layer transaction.</p>
              </div>
            ) : (
              <div className="positions">
                {positions.map((position) => (
                  <div className="position" key={position.id}>
                    <div>
                      <strong>{position.side}</strong>
                      <span>{position.marketTitle}</span>
                    </div>
                    {position.won && !position.claimTxHash ? (
                      <button className="claim-btn" type="button" onClick={() => claimPosition(position)}>
                        claim
                      </button>
                    ) : (
                      <em className={position.won ? 'won' : ''}>
                        {position.claimTxHash
                          ? 'claimed'
                          : position.settled
                            ? position.won
                              ? 'claimable'
                              : 'settled'
                            : 'open'}
                      </em>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="side-card leaderboard">
            <div className="section-title compact">
              <span>Game layer</span>
              <h2>Prophet board</h2>
            </div>
            <ol>
              <li>
                <span>0x7e57...FIFA</span>
                <strong>{wonPositions} wins</strong>
              </li>
              <li>
                <span>0xB0ld...Goal</span>
                <strong>3 wins</strong>
              </li>
              <li>
                <span>0xAgen...Xlay</span>
                <strong>2 wins</strong>
              </li>
            </ol>
            <button className="full secondary" type="button" onClick={shareToX}>
              <Trophy size={17} /> Generate X share card
            </button>
          </div>
        </aside>
      </section>
      )}

      <section className="build-strip">
        <div>
          <Zap size={18} />
          <strong>Hackathon MVP</strong>
          <span>Prediction market contracts, OKX Wallet flow, X Layer network config, AI match theses, settlement demo.</span>
        </div>
        <p>{toast}</p>
      </section>
    </main>
  )
}

export default App
