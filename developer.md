# Zama Protocol / fhEVM Developer Notes (Compiled)

> Source: https://docs.zama.org/homepage/ and linked sub-pages under https://docs.zama.org/protocol
>
> Scope note: The Zama docs are large and frequently updated. This file consolidates the **core, actionable information for building fhEVM (FHEVM) Solidity contracts + TS/React frontends via Relayer SDK**, with **direct source links** for verification.

---

## 1. High-level architecture (what you are building on)

### 1.1 Zama Confidential Blockchain Protocol (Zama Protocol)

- You deploy your confidential smart contract on an EVM **host chain** (e.g., Ethereum Sepolia).
- On-chain “encrypted values” are not plaintext; they are **ciphertext handles** (pointers).
- Actual FHE computation is performed by off-chain components (coprocessors) coordinated by the protocol.

**Key components** (overview):
- **FHEVM Solidity library**: encrypted types + operators usable in Solidity.
- **Host contracts**: trusted on-chain contracts on the host chain; manage ACL and trigger encrypted computation.
- **Coprocessors**: verify encrypted inputs, run FHE computations, commit results.
- **Gateway**: orchestrates protocol, validates encrypted inputs, manages ACL, coordinates coprocessors + KMS.
- **KMS (Key Management Service)**: threshold MPC network; generates/rotates keys; handles secure verifiable decryption.
- **Relayer & Oracle**: off-chain service to forward encryption/decryption requests to Gateway/KMS.

Source:
- https://docs.zama.org/protocol/protocol/overview

### 1.2 Symbolic execution (why encrypted ops feel “native”)

- When a contract calls the FHE library (e.g. `FHE.add`), the host chain **does not** compute FHE. It emits information/events so coprocessors compute results.
- Encrypted ops can be **chained** without waiting, because values are ciphertext handles.
- You must wait only when a ciphertext needs to be **decrypted**.

Source:
- https://docs.zama.org/protocol/zama-protocol-litepaper (Technical details → Symbolic execution)

### 1.3 Threshold decryption (why ACL matters)

- All ciphertexts are encrypted under a common public key; private key is split across KMS parties.
- A user/contract can decrypt a value only if it was explicitly **allowed** (ACL) by the producing contract.
- Decryption is a request to the Gateway (or via Relayer), and KMS produces a proof/signatures.

Source:
- https://docs.zama.org/protocol/zama-protocol-litepaper (Technical details → Threshold decryption)

---

## 2. Solidity development: fhevm encrypted types, operations, ACL

### 2.1 Encrypted data types

FHEVM introduces encrypted types compatible with Solidity:
- **Booleans**: `ebool`
- **Unsigned ints**: `euint8`, `euint16`, `euint32`, `euint64`, `euint128`, `euint256`
- **Addresses**: `eaddress`

For encrypted input parameters (ciphertext coming from client side):
- `externalEbool`
- `externalEaddress`
- `externalEuintXX`

Source:
- https://docs.zama.org/protocol/solidity-guides/getting-started/overview
- https://docs.zama.org/protocol/solidity-guides/smart-contract/types

### 2.2 Casting / importing encrypted values

- **Validate + convert encrypted inputs** using casting functions like:
  - `FHE.asEuintXX`
  - `FHE.asEbool`
  - `FHE.asEaddress`

These functions validate the ciphertext against its proof (ZKPoK) and return typed encrypted values.

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/inputs

For “fresh ciphertexts” coming from Relayer SDK, the Solidity side typically uses:
- `FHE.fromExternal(externalEuint64 a, bytes proof)`

Source:
- https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/input

### 2.3 Operations on encrypted types

Confidential computation supports (non-exhaustive list):

**Arithmetic**:
- `FHE.add`, `FHE.sub`, `FHE.mul`, `FHE.min`, `FHE.max`, `FHE.neg`
- `FHE.div`, `FHE.rem` **only with plaintext divisor** (rhs must be non-encrypted)

**Bitwise**:
- `FHE.and`, `FHE.or`, `FHE.xor`, `FHE.not`
- `FHE.shl`, `FHE.shr`, `FHE.rotl`, `FHE.rotr`

**Comparison**:
- `FHE.eq`, `FHE.ne`, `FHE.lt`, `FHE.le`, `FHE.gt`, `FHE.ge`

**Branching / conditional selection**:
- `FHE.select`

**Randomness**:
- `FHE.randEuintX`, plus bounded variants referenced in types list

Important difference vs Solidity shifts:
- shift amount is computed modulo the bit-width of the first operand.

Sources:
- https://docs.zama.org/protocol/solidity-guides/getting-started/overview
- https://docs.zama.org/protocol/solidity-guides/smart-contract/operations
- https://docs.zama.org/protocol/solidity-guides/smart-contract/types

### 2.4 Access Control List (ACL)

The ACL determines **who can access (operate on / decrypt)** each ciphertext.

#### 2.4.1 Granting access
- **Permanent allowance**: `FHE.allow(ciphertext, address)`
- **Permanent to current contract**: `FHE.allowThis(ciphertext)` (equivalent to allowing `address(this)`)
- **Transient allowance**: `FHE.allowTransient(ciphertext, address)` (only for current tx)

Chaining syntax is available:
- `using FHE for *; ciphertext.allow(addr1).allow(addr2);`

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/acl/acl_examples
- https://docs.zama.org/protocol/solidity-guides/smart-contract/acl

#### 2.4.2 Verifying access
- `FHE.isSenderAllowed(ciphertext)`
- `FHE.isAllowed(ciphertext, address)`
- `FHE.isPubliclyDecryptable(ciphertext)`

Source:
- https://docs.zama.org/protocol/solidity-guides/getting-started/overview
- https://docs.zama.org/protocol/solidity-guides/smart-contract/acl

#### 2.4.3 Making a ciphertext publicly decryptable
- On-chain: `FHE.makePubliclyDecryptable(ciphertext)`

This permanently authorizes anyone to request public decryption off-chain **as long as the calling contract had ACL permission to the handle**.

Source:
- https://docs.zama.org/protocol/solidity-guides/getting-started/overview
- https://docs.zama.org/protocol/solidity-guides/smart-contract/oracle

#### 2.4.4 User decryption requires allowing BOTH user and contract
If a ciphertext can be decrypted by a user, access must be granted to them.
Additionally, because user decryption involves a signature of a public key associated with the contract address, the ciphertext must be allowed for both:
- the **user**
- the **contract**

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/acl/acl_examples (ACL for user decryption)

---

## 3. Encrypted inputs (client → contract) and proof validation

### 3.1 What are encrypted inputs
Encrypted inputs are ciphertexts submitted by users, keeping sensitive values confidential while still allowing computation.

Key characteristics:
- **Confidentiality**: encrypted under the protocol public key.
- **Validation via ZKPoKs**: proof that user knows plaintext of ciphertext; prevents replay/misuse.
- **Efficient packing**: multiple inputs packed into a single ciphertext + proof.

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/inputs

### 3.2 Parameter order
Developers can choose function parameter order freely; there is **no required correspondence** between:
- order of encrypted inputs constructed in TS
- order of Solidity args

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/inputs

### 3.3 Validating encrypted inputs on-chain
Use `FHE.asEuintXX / FHE.asEbool / FHE.asEaddress` to validate input with proof and cast to encrypted type.

Source:
- https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/inputs

---

## 4. Decryption workflows

Zama supports decryption flows with cryptographic proof verification.

### 4.1 Public decryption (publish clear result)
Typical workflow:
1) On-chain: mark ciphertext publicly decryptable
- `FHE.makePubliclyDecryptable(handle)`
2) Off-chain via Relayer SDK: request public decryption
- `publicDecrypt(handles)` returns:
  - `clearValues`: mapping handle → raw clear value
  - `abiEncodedClearValues`: ABI-encoded values (order matches handles)
  - `decryptionProof`: KMS signatures/metadata
3) On-chain: verify proof before accepting the plaintext callback
- `FHE.checkSignatures(handlesList, abiEncodedCleartexts, decryptionProof)`

Important:
- Order is critical: i-th handle corresponds to i-th encoded cleartext.
- Callback should implement replay protection.

Source:
- https://docs.zama.org/protocol/solidity-guides/smart-contract/oracle

### 4.2 User decryption (show a user their own encrypted value)
High-level requirement:
- user must be explicitly allowed in ACL, and contract also allowed.

Relayer SDK provides user decryption pages (see Relayer SDK docs):
- https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/decryption

---

## 5. Contract configuration and network wiring

### 5.1 Network configuration contracts
To utilize encrypted computations, you must configure:
- FHE library / coprocessor addresses
- Oracle address

The `fhevm` package provides prebuilt configuration contracts to avoid manual address management.

Configured components include addresses for:
- `ACL`
- `FHEVMExecutor`
- `KMSVerifier`
- `InputVerifier`
- Decryption oracle

Key items:
- `ZamaConfig` provides network-specific config structs.
- `ZamaEthereumConfig` is inherited by your contract; constructor calls `FHE.setCoprocessor(...)`.
- `isInitialized` helps guard against uninitialized encrypted variables.

Sources:
- https://docs.zama.org/protocol/solidity-guides/smart-contract/configure

---

## 6. Hardhat development and testing

### 6.1 Recommended starting point
Use the official template:
- https://github.com/zama-ai/fhevm-hardhat-template

Hardhat setup notes:
- Use Node.js LTS (even-numbered, e.g. v18.x/v20.x). Hardhat warns on odd versions.
- For Sepolia deployment, set Hardhat config vars:
  - `MNEMONIC`
  - `INFURA_API_KEY`

Source:
- https://docs.zama.org/protocol/solidity-guides/getting-started/setup

### 6.2 Hardhat plugin
Install:
- `@fhevm/hardhat-plugin`

It extends Hardhat with APIs to:
- encrypt/decrypt data
- run tests with different FHEVM runtime modes
- write FHEVM tasks

Source:
- https://docs.zama.org/protocol/solidity-guides/development-guide/hardhat

### 6.3 Runtime modes (important for correct expectations)
Provided by Hardhat plugin:
1) **Hardhat default (in-memory)**: mock encryption, fast, good for CI/unit tests.
2) **Hardhat node (localhost server)**: mock encryption, persistent state, good for frontend integration.
3) **Sepolia testnet**: real encryption, full stack, slower, requires Sepolia ETH.

Source:
- https://docs.zama.org/protocol/solidity-guides/development-guide/hardhat/run_test

Common commands mentioned:
- `npx hardhat test --network hardhat`
- `npx hardhat node`
- `npx hardhat test --network localhost`
- `npx hardhat deploy --network localhost`
- `npx hardhat fhevm check-fhevm-compatibility --network <net> --address <contract>`
- `npx hardhat clean`
- `npx hardhat compile --network sepolia`
- `npx hardhat deploy --network sepolia`

Source:
- https://docs.zama.org/protocol/solidity-guides/development-guide/hardhat/run_test

---

## 7. Relayer SDK (Frontend / Wallet / dApp integration)

### 7.1 What it is
`@zama-fhe/relayer-sdk` is a JavaScript/TypeScript SDK to:
- create encrypted inputs
- register ciphertexts via the relayer
- request user or public decryptions

You do not need to run Zama infrastructure in your app; you interact with the protocol via HTTP calls to the Relayer.

Source:
- https://docs.zama.org/protocol/relayer-sdk-guides
- https://docs.zama.org/protocol/examples/openzeppelin-confidential-contracts/wallet-guide

### 7.2 Initialization (Sepolia example)
Create an instance (`FhevmInstance`) with addresses + chain ids + relayer URL.
Example config includes:
- `aclContractAddress`
- `kmsContractAddress`
- `inputVerifierContractAddress`
- `verifyingContractAddressDecryption` (gateway chain)
- `verifyingContractAddressInputVerification` (gateway chain)
- `chainId` (host chain, e.g. Sepolia `11155111`)
- `gatewayChainId` (example `10901`)
- `network` / RPC
- `relayerUrl` (e.g. `https://relayer.testnet.zama.org`)

There is also a shortcut:
- `createInstance(SepoliaConfig)`

Source:
- https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/initialization

### 7.3 Web apps setup (WASM / Worker packaging)
The SDK includes WASM + WebWorkers. Recommended for simpler bundling and SSR contexts:
- use Zama CDN

UMD CDN example:
- `https://cdn.zama.org/relayer-sdk-js/<package-version>/relayer-sdk-js.umd.cjs`

Initialization steps:
- load TFHE WASM with `initSDK()`
- then `createInstance(...)`

Sources:
- https://docs.zama.org/protocol/relayer-sdk-guides/development-guide/webapp

### 7.4 Creating encrypted inputs (client side)
Typical pattern:
- `instance.createEncryptedInput(contractAddress, userAddress)`
- add typed values: `add64`, `addBool`, `addAddress`, etc.
- `await buffer.encrypt()` encrypts + generates proof + uploads via relayer
- returns `ciphertexts.handles[]` and `ciphertexts.inputProof`

These are passed to Solidity function that accepts `externalEuintXX ... , bytes proof` and imports with `FHE.fromExternal`.

Source:
- https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/input

---

## 8. Wallet integration UX guidance (recommended patterns)

From Zama wallet integration guide:
- **Caching**: cache decrypted values for session, provide refresh.
- **Permissions**: treat user decryption as a grant with scope/duration; show included contracts + expiry.
- **Indicators**: use badges/icons for encrypted amounts; avoid showing zero when undisclosed.
- **Operator visibility**: show operator approvals with expiry and revoke.
- **Failure modes**: differentiate decryption denied vs missing ACL vs expired session; guided recovery.

Testing environment guidance:
- start with SDK built-in Sepolia config or local Hardhat network
- for unit tests, prefer mocked mode/fixtures preserving call shapes

Source:
- https://docs.zama.org/protocol/examples/openzeppelin-confidential-contracts/wallet-guide

---

## 9. Design guidance: converting a classic contract to fhEVM

Process recommended by Zama:
1) Write standard Solidity contract with core logic.
2) Identify sensitive variables/operations (which values need privacy).
3) Replace with encrypted types + FHE operators; accept encrypted inputs.

Important architectural change:
- results may remain hidden until an explicit **decryption request**; business logic can become **async** around decrypt.

Source:
- https://docs.zama.org/protocol/solidity-guides/development-guide/transform_smart_contract_with_fhevm

---

## 10. Next steps for your dApp project

If you want, the next concrete step is: define the privacy-critical user flows and map them to:
- encrypted inputs (client)
- on-chain encrypted computation
- decryption strategy (user decryption vs public decryption)
- ACL strategy

---

## Appendix: Quick link index

- FHEVM Solidity overview: https://docs.zama.org/protocol/solidity-guides/getting-started/overview
- Types: https://docs.zama.org/protocol/solidity-guides/smart-contract/types
- Operations: https://docs.zama.org/protocol/solidity-guides/smart-contract/operations
- ACL (guide): https://docs.zama.org/protocol/solidity-guides/smart-contract/acl
- ACL examples: https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/acl/acl_examples
- Encrypted inputs: https://docs.zama.org/protocol/solidity-guides/v0.8/smart-contract/inputs
- Decryption / Oracle: https://docs.zama.org/protocol/solidity-guides/smart-contract/oracle
- Hardhat setup: https://docs.zama.org/protocol/solidity-guides/getting-started/setup
- Hardhat plugin: https://docs.zama.org/protocol/solidity-guides/development-guide/hardhat
- Run tests / modes: https://docs.zama.org/protocol/solidity-guides/development-guide/hardhat/run_test
- Relayer SDK overview: https://docs.zama.org/protocol/relayer-sdk-guides
- Relayer SDK webapp guide: https://docs.zama.org/protocol/relayer-sdk-guides/development-guide/webapp
- Relayer SDK initialization: https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/initialization
- Relayer SDK input: https://docs.zama.org/protocol/relayer-sdk-guides/fhevm-relayer/input
- Wallet integration guide: https://docs.zama.org/protocol/examples/openzeppelin-confidential-contracts/wallet-guide
- Litepaper: https://docs.zama.org/protocol/zama-protocol-litepaper
