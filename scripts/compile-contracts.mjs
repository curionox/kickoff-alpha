import fs from 'node:fs'
import path from 'node:path'
import solc from 'solc'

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
  process.exitCode = 1
} else {
  const contracts = Object.keys(output.contracts['KickoffAlphaMarket.sol'])
  console.log(`Compiled contracts: ${contracts.join(', ')}`)
}
