
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MONAD_TESTNET_CONFIG, WALLETCONNECT_PROJECT_ID } from './constants';

const queryClient = new QueryClient();

const chains = [MONAD_TESTNET_CONFIG] as const;

const wagmiConfig = defaultWagmiConfig({
  chains,
  projectId: WALLETCONNECT_PROJECT_ID,
  metadata: {
    name: 'ChadFlip',
    description: 'ChadFlip Crypto Betting Game',
    url: 'https://web3modal.com',
    icons: ['https://avatars.githubusercontent.com/u/37784886']
  }
});

// FIX: Removed the `chains` property from the `createWeb3Modal` call. It is not a valid property, and the wagmiConfig already provides the chains.
createWeb3Modal({ wagmiConfig, projectId: WALLETCONNECT_PROJECT_ID });

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>
);