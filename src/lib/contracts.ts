import { Contract, parseEther } from 'ethers'
import { getBrowserProvider, switchToXLayer } from './xlayer'
import type { Market, PositionSide } from './types'

export const MARKET_ABI = [
  'function buyYes() payable',
  'function buyNo() payable',
  'function claim()',
  'function resolve(uint8 finalOutcome)',
  'function outcome() view returns (uint8)',
  'function yesShares(address) view returns (uint256)',
  'function noShares(address) view returns (uint256)',
  'function claimed(address) view returns (bool)',
  'function totalYes() view returns (uint256)',
  'function totalNo() view returns (uint256)',
]

export const DEFAULT_STAKE_OKB = '0.0001'

export function hasOnChainMarket(market: Market) {
  return Boolean(market.contractAddress && market.contractAddress.startsWith('0x'))
}

export async function buyOnChainShares(market: Market, side: PositionSide) {
  if (!market.contractAddress) {
    throw new Error('This market is missing a deployed X Layer contract.')
  }

  await switchToXLayer()
  const provider = getBrowserProvider()
  if (!provider) {
    throw new Error('Connect OKX Wallet before placing an on-chain bet.')
  }

  const signer = await provider.getSigner()
  const contract = new Contract(market.contractAddress, MARKET_ABI, signer)
  const tx =
    side === 'YES'
      ? await contract.buyYes({ value: parseEther(DEFAULT_STAKE_OKB) })
      : await contract.buyNo({ value: parseEther(DEFAULT_STAKE_OKB) })

  const receipt = await tx.wait()
  return {
    hash: tx.hash as string,
    blockNumber: Number(receipt?.blockNumber ?? 0),
  }
}

export async function claimOnChainMarket(market: Market) {
  if (!market.contractAddress) {
    throw new Error('This market is missing a deployed X Layer contract.')
  }

  await switchToXLayer()
  const provider = getBrowserProvider()
  if (!provider) {
    throw new Error('Connect OKX Wallet before claiming.')
  }

  const signer = await provider.getSigner()
  const contract = new Contract(market.contractAddress, MARKET_ABI, signer)
  const tx = await contract.claim()
  await tx.wait()
  return tx.hash as string
}

export async function resolveOnChainMarket(market: Market, yesWins: boolean) {
  if (!market.contractAddress) {
    throw new Error('This market is missing a deployed X Layer contract.')
  }

  await switchToXLayer()
  const provider = getBrowserProvider()
  if (!provider) {
    throw new Error('Connect the oracle wallet before settling.')
  }

  const signer = await provider.getSigner()
  const contract = new Contract(market.contractAddress, MARKET_ABI, signer)
  const tx = await contract.resolve(yesWins ? 1 : 2)
  await tx.wait()
  return tx.hash as string
}
