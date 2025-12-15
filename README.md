# Speed Challenge

A decentralized application (DApp) for testing reaction speed using fully homomorphic encryption (FHEVM) on the blockchain.

## Features

- **FHEVM Integration**: Uses Zama's FHEVM for end-to-end encrypted reaction time storage
- **Leaderboard**: Encrypted top-10 leaderboard with world record tracking
- **Privacy-Preserving**: Reaction times remain encrypted on-chain
- **React Frontend**: Modern React + Vite frontend with wallet integration
- **Hardhat Backend**: Solidity smart contracts with TypeScript tooling

## Project Structure

```
SpeedChallenge/
├── backend/          # Hardhat project with Solidity contracts
├── frontend/         # React + Vite frontend application
└── .github/          # GitHub Actions workflows
```

## Getting Started

### Backend Setup

```bash
cd backend
npm install
npm run compile
npm run deploy:localhost
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Technology Stack

- **Smart Contracts**: Solidity 0.8.27
- **Frontend**: React 18, Vite, TypeScript
- **Blockchain**: Ethereum (Sepolia testnet)
- **Encryption**: FHEVM (Zama)
- **Build Tool**: Hardhat

## License

MIT
