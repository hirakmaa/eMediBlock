# eMediBlock

**Archived release:** <https://doi.org/10.5281/zenodo.25666488>

Smart contracts, gas benchmarks and an attack suite for the framework described in:

> **A Secure Service-Oriented Framework for Electronic Health Record Management Using Blockchain**
> Kaveri Banerjee, Soumyadip Chowdhury, Sajal Saha, Hirak Mazumdar, Sunil Kumar Singh
> *Scientific Reports* (2026), <https://doi.org/10.1038/s41598-026-78387-4>

[`docs/MANUSCRIPT_MAP.md`](docs/MANUSCRIPT_MAP.md) maps the claims of the paper to
the files meant to check them. Not all of those files exist yet.

> **Dataset, not code.** The healthcare dataset used in Section 4.1 lives in a
> separate repository — Reference [34] of the paper,
> [imranbdcse/healthcaredatasets](https://github.com/imranbdcse/healthcaredatasets/blob/DataScience/healthcare_dataset.csv).
> It contains no code. `data/download_dataset.py` fetches it and selects 20
> records by a rule stated in the script.

---

## Status — read this before citing any number

**The numbers in the paper did not come from this code.** The paper was published
on 20 November 2026. This repository is a separate implementation, and its
contracts were corrected after that date. The code that produced the published
numbers is not included here.

- **Gas and contract size:** `npm run bench` measures this code. Several of its
  results differ from the paper, and the cause has not been established.
- **Offline experiments and figures:** not included. `offline/README.md` holds only
  a specification, so the enumeration, recovery, FHIR and scheduler results of the
  paper cannot be reproduced from this repository.
- **Attack suite:** run it with `npm test`.

| Corrected after publication | Effect |
|---|---|
| `EMediBlockConsent.sol` | A grant still pending when the patient calls `revokeConsent` can no longer land afterwards and restore access |
| `EMediBlockEmergency.sol`, `MedicalHealthRecord.sol` | Emergency reads work, and are limited to the patient the access was opened for |
| `bench/gas_access.js` | The list scan is measured in its worst case |

---

## Quick start

```bash
git clone https://github.com/hirakmaa/eMediBlock.git
cd eMediBlock

npm install                 # Hardhat toolchain
npm run compile             # solc 0.8.20

npm test                    # the attack suite — Section 4.2
npm run bench               # gas and size measurements — Sections 4.1, 4.3

python3 data/download_dataset.py    # optional: the 20-record selection
```

`npm run all` runs the tests and the benchmarks. To measure against a public test
network instead of the local chain, copy `.env.example` to `.env`, fill in an Infura
endpoint and a funded Sepolia test key, then `npm run bench:sepolia`.

---

## What implements what

The paper's contributions C1–C6 map onto files as follows.

| | Contribution | Implemented in | Verified by |
|---|---|---|---|
| **C1** | Consent withdrawal takes effect at once | `contracts/EMediBlockConsent.sol` | `test/attacks` A3–A5 |
| **C2** | Accountable emergency access | `contracts/EMediBlockEmergency.sol` | `test/attacks` A9–A11 |
| **C3** | Batched Merkle anchoring | `contracts/EMediBlockAnchor.sol` | `bench/gas_anchor_batch.js` |
| **C4** | Consent-gated erasure-coded recovery | `contracts/EMediBlockRecovery.sol` | not included |
| **C5** | Integrity over canonical HL7 FHIR | not included | not included |
| **C6** | Congestion-aware scheduling | not included | not included |

The **coarse-grained** contribution — the service decomposition and the single
consent policy every service is invoked through — is visible in the dependency
direction: services call *downward* into `EMediBlockConsent.canRead` and nothing
calls back. No service carries its own permission test. That is why the security
objectives of Section 3.1 are properties of the framework rather than of
individual services.

### Contract suite

```
contracts/
├── EMediBlockRegistry.sol      identities and roles            (F1)
├── EMediBlockConsent.sol       epoch-fenced consent            (C1, F3, F4)
├── EMediBlockAnchor.sol        batched Merkle anchoring        (C3, F2, F9)
├── EMediBlockEmergency.sol     accountable break-glass         (C2, F5)
├── EMediBlockRecovery.sol      consent-gated recovery          (C4, F8)
├── MedicalHealthRecord.sol     record service, mediated reads  (F2, F4, F9)
├── baseline/
│   └── ConventionalConsent.sol the list-scan design, for comparison only
├── test/                       test-only helpers, never deployed
└── legacy/
    └── MedicalHealthRecord_v0.4.17.sol   the original prototype, preserved
```

The split is by **responsibility**, not by service, so that the consent policy
has exactly one implementation. `EMediBlockEmergency` is deliberately separate:
its logging and expiry obligations are far stricter, and keeping it apart means
a caller cannot reach the consent contract directly and bypass them.

### On `contracts/legacy/`

`MedicalHealthRecord_v0.4.17.sol` is the authors' original prototype, kept
verbatim and **not** deployed. It is in the repository so that the design's
evolution is on the record. It implements none of C1–C6: it has no access
control of any kind, no consent mechanism, no emergency route, no batched
anchoring and no recovery, and it targets a Solidity version that has not
compiled since 0.5. Its working descendant is `contracts/MedicalHealthRecord.sol`,
which keeps the original record model and event names and adds everything the
original lacked.

---

## The one result worth understanding

Consent withdrawal is correct **under adversarial transaction ordering**. That
is the claim the paper stands on, and it is the one this repository makes
checkable.

Every patient carries a monotonically increasing consent *epoch*. A grant is
stamped with the epoch current when it was made, and is valid only while the
stamp still matches. Two things follow:

- `revokeAll()` advances the epoch by one. That single storage write invalidates
  every outstanding grant at once, so there is no intermediate state in which one
  doctor is revoked and another is not — nothing for an attacker who controls
  block ordering to interleave a read into.
- `grantConsent(grantee, recordType, expectedEpoch, expectedRevocations)` reverts
  on a stale epoch. A grant transaction still sitting in the mempool when the
  epoch advances cannot land afterwards against the patient's revised intention.

`revokeConsent()` withdraws a single grant without moving the epoch. It advances a
counter for that grant, which `grantConsent` checks through `expectedRevocations`,
so a pending grant cannot undo a single withdrawal either (attack **A4b**).

Attack **A4** in the suite is exactly this: sign a grant, revoke before it is
mined, then try to land the grant. It must revert.

The conventional design, rebuilt in `baseline/ConventionalConsent.sol`, fails
both ways: withdrawal is per-grantee, so the read window exists, and the
permission check scans a list, so its cost grows with the number of grants.

---

## Repository layout

```
contracts/     Solidity sources (above)
test/          attack suite (Section 4.2)
bench/         gas and size measurement; writes results/
offline/       specification of the offline experiments; no code yet
data/          dataset fetch and the 20-record selection
results/       output of `npm run bench`; empty until you run it
figures/       notes on the figures; no code yet
docs/          MANUSCRIPT_MAP.md
```

---

## Requirements

- Node.js ≥ 18 and npm
- Python ≥ 3.10, only for `data/download_dataset.py`
- No account, key or paid service is needed for the local benchmarks. Sepolia
  runs need an RPC endpoint and a funded test key; the test currency has no
  value.

---

## Citing

See [`CITATION.cff`](CITATION.cff). Please cite both the paper and the archived
software release.

## Licence

MIT — see [`LICENSE`](LICENSE).
