import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import solc from 'solc'
import { ContractFactory, JsonRpcProvider, Wallet, formatEther } from 'ethers'

const rpcUrl = process.env.XLAYER_RPC_URL ?? 'https://rpc.xlayer.tech'
const privateKey = process.env.XLAYER_DEPLOYER_PRIVATE_KEY

if (!privateKey) {
  throw new Error('Missing XLAYER_DEPLOYER_PRIVATE_KEY in .env')
}

const contractPath = path.resolve('contracts', 'KickoffAlphaMarket.sol')
const source = fs.readFileSync(contractPath, 'utf8')

const input = {
  language: 'Solidity',
  sources: {
    'KickoffAlphaMarket.sol': {
      content: source,
    },
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object'],
      },
    },
  },
}

const output = JSON.parse(solc.compile(JSON.stringify(input)))
const errors = output.errors?.filter((item) => item.severity === 'error') ?? []

if (errors.length > 0) {
  console.error(errors)
  throw new Error('Solidity compilation failed')
}

const compiled = output.contracts['KickoffAlphaMarket.sol'].KickoffAlphaFactory
const provider = new JsonRpcProvider(rpcUrl, 196)
const deployer = new Wallet(privateKey, provider)
const balance = await provider.getBalance(deployer.address)

console.log(`Network: X Layer (${rpcUrl})`)
console.log(`Deployer: ${deployer.address}`)
console.log(`Balance: ${formatEther(balance)} OKB`)

const factory = new ContractFactory(compiled.abi, compiled.evm.bytecode.object, deployer)
const contract = await factory.deploy(deployer.address)
await contract.waitForDeployment()

const factoryAddress = await contract.getAddress()
console.log(`KickoffAlphaFactory deployed: ${factoryAddress}`)

const closeTime = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60
const questions = [
  "Argentina scores before 30'",
  'At least one first-half goal',
  'France scores the next goal',
]

const deployedMarkets = []

for (const question of questions) {
  const tx = await contract.createMarket(question, closeTime)
  const receipt = await tx.wait()
  const event = receipt.logs
    .map((log) => {
      try {
        return contract.interface.parseLog(log)
      } catch {
        return null
      }
    })
    .find((log) => log?.name === 'MarketCreated')

  console.log(`Market created: ${question}`)
  console.log(`  address: ${event?.args.market}`)
  deployedMarkets.push({
    question,
    address: event?.args.market,
  })
}

const envLines = [
  `VITE_KICKOFF_FACTORY_ADDRESS=${factoryAddress}`,
  `VITE_MARKET_ARG_GOAL_30=${deployedMarkets[0]?.address ?? ''}`,
  `VITE_MARKET_FIRST_HALF_GOAL=${deployedMarkets[1]?.address ?? ''}`,
  `VITE_MARKET_FRANCE_NEXT_GOAL=${deployedMarkets[2]?.address ?? ''}`,
]

fs.writeFileSync(path.resolve('.env.deployed'), `${envLines.join('\n')}\n`)
console.log('Wrote frontend deployment config to .env.deployed')
