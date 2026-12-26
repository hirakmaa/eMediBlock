# results/

**This folder is empty in release 1.0.0.** `npm run bench` and `npm test` write the
files below. They measure this code, which did not produce the numbers in the
paper.

| File | Produced by | Feeds |
|---|---|---|
| `contract_size.json` | `npx hardhat run bench/contract_size.js` | Section 4.1, contract optimisation |
| `gas_access.json` | `npx hardhat run bench/gas_access.js` | Section 4.3, checking permission |
| `gas_anchor_batch.json` | `npx hardhat run bench/gas_anchor_batch.js` | Section 4.3, cost of anchoring |
| `results.json` | `npm run bench` (merges the above) | all on-chain measurements of this code |
| `gas-report.txt` | hardhat-gas-reporter, during `npm test` | supporting detail |

## The rule

Do not hand-edit anything in this directory.
