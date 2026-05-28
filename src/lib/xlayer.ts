import { BrowserProvider, type Eip1193Provider } from 'ethers'

export const XLAYER_MAINNET = {
  chainId: '0xc4',
  chainName: 'X Layer Mainnet',
  nativeCurrency: {
    name: 'OKB',
    symbol: 'OKB',
    decimals: 18,
  },
  rpcUrls: ['https://rpc.xlayer.tech'],
  blockExplorerUrls: ['https://www.oklink.com/xlayer'],
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      isOkxWallet?: boolean
      providers?: Array<Eip1193Provider & { isOkxWallet?: boolean }>
    }
    okxwallet?: Eip1193Provider
  }
}

export function getInjectedProvider() {
  if (window.okxwallet) return window.okxwallet
  const providers = window.ethereum?.providers
  const okxProvider = providers?.find((provider) => provider.isOkxWallet)
  return okxProvider ?? window.ethereum
}

export async function connectWallet() {
  const injected = getInjectedProvider()
  if (!injected) {
    throw new Error('No injected wallet found. Install OKX Wallet or use demo mode.')
  }

  const accounts = (await injected.request({
    method: 'eth_requestAccounts',
  })) as string[]
  const chainId = (await injected.request({ method: 'eth_chainId' })) as string

  return {
    address: accounts[0],
    chainId,
    connectedWith:
      window.okxwallet || window.ethereum?.isOkxWallet ? 'OKX Wallet' : 'Injected Wallet',
  } as const
}

export async function switchToXLayer() {
  const injected = getInjectedProvider()
  if (!injected) {
    throw new Error('Wallet provider unavailable.')
  }

  try {
    await injected.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: XLAYER_MAINNET.chainId }],
    })
  } catch (error) {
    const maybeError = error as { code?: number }
    if (maybeError.code !== 4902) throw error
    await injected.request({
      method: 'wallet_addEthereumChain',
      params: [XLAYER_MAINNET],
    })
  }
}

export function getBrowserProvider() {
  const injected = getInjectedProvider()
  if (!injected) return null
  return new BrowserProvider(injected)
}

export function shortAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}
