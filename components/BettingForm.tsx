import React, { useState, useMemo } from 'react';
import { BetDirection, Leverage, Duration, QuickAmount, Bet } from '../types';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits, formatUnits, maxUint256 } from 'viem';
import { CHAD_TOKEN_ADDRESS, MON_TOKEN_ADDRESS, CHADFLIP_CONTRACT_ADDRESS, chadFlipContractABI, erc20ABI } from '../constants';
import Card from './ui/Card';

interface BettingFormProps {
  onPlaceBet: (bet: Bet) => void;
  currentPrice: number;
}

const ButtonGroup = <T extends string | number>({ options, selected, onSelect }: { options: {value: T, label: string}[], selected: T, onSelect: (value: T) => void }) => (
  <div className="relative flex w-full rounded-md bg-[#0D0E11] p-1 space-x-1">
     {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onSelect(opt.value)}
          className={`relative flex-1 text-center py-2 px-2 rounded-md text-xs font-bold transition-colors duration-300 focus:outline-none z-10 ${
            selected === opt.value ? 'text-black' : 'text-secondary hover:text-primary'
          }`}
        >
          {opt.label}
        </button>
      ))}
       <div 
        className="absolute top-1 bottom-1 bg-brand rounded shadow-[0_0_15px_-3px_var(--glow-color)] transition-all duration-300 ease-out"
        style={{
            width: `calc(${100 / options.length}% - 4px)`,
            transform: `translateX(calc(${options.findIndex(o => o.value === selected)} * 100% + ${options.findIndex(o => o.value === selected) * 4}px + 2px))`
        }}
      />
  </div>
);

const QuickAmountButtonGroup = ({ options, onSelect }: { options: {value: QuickAmount, label: string}[], onSelect: (value: QuickAmount) => void }) => (
  <div className="flex w-full rounded-md bg-[#0D0E11] p-1 space-x-1">
    {options.map(opt => (
       <button
        key={opt.value}
        onClick={() => onSelect(opt.value)}
        className="flex-1 text-center py-2 px-2 rounded bg-[#2D2D2D] text-secondary hover:bg-gray-700 hover:text-primary text-xs font-bold transition-colors duration-200 focus:outline-none"
      >
        {opt.label}
      </button>
    ))}
  </div>
);

const BettingForm: React.FC<BettingFormProps> = ({ onPlaceBet, currentPrice }) => {
  const [direction, setDirection] = useState<BetDirection>('UP');
  const [leverage, setLeverage] = useState<Leverage>(1);
  const [duration, setDuration] = useState<Duration>(60);
  const [amount, setAmount] = useState<number>(10);

  const { address, isConnected } = useAccount();
  const { writeContractAsync, data: hash, isPending: isConfirming } = useWriteContract();
  
  // --- Contract Data Hooks ---
  const { data: chadBalance } = useReadContract({ abi: erc20ABI, address: CHAD_TOKEN_ADDRESS, functionName: 'balanceOf', args: [address!], query: { enabled: isConnected }});
  const { data: monBalance } = useReadContract({ abi: erc20ABI, address: MON_TOKEN_ADDRESS, functionName: 'balanceOf', args: [address!], query: { enabled: isConnected && leverage > 1 }});
  const { data: chadAllowance, refetch: refetchChadAllowance } = useReadContract({ abi: erc20ABI, address: CHAD_TOKEN_ADDRESS, functionName: 'allowance', args: [address!, CHADFLIP_CONTRACT_ADDRESS], query: { enabled: isConnected }});
  const { data: monAllowance, refetch: refetchMonAllowance } = useReadContract({ abi: erc20ABI, address: MON_TOKEN_ADDRESS, functionName: 'allowance', args: [address!, CHADFLIP_CONTRACT_ADDRESS], query: { enabled: isConnected && leverage > 1 }});
  const { data: houseEdgeData } = useReadContract({ abi: chadFlipContractABI, address: CHADFLIP_CONTRACT_ADDRESS, functionName: 'houseEdgePercent', query: { enabled: isConnected }});

  const { isLoading: isTxLoading, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({ hash });
  
  React.useEffect(() => {
    if (isTxSuccess) {
      refetchChadAllowance();
      refetchMonAllowance();
    }
  }, [isTxSuccess, refetchChadAllowance, refetchMonAllowance]);
  
  const collateralNeeded = useMemo(() => leverage > 1 ? amount * (leverage - 1) : 0, [amount, leverage]);
  
  const needsChadApproval = useMemo(() => {
    if (!chadAllowance || !amount || amount <= 0) return false;
    return chadAllowance < parseUnits(amount.toString(), 18);
  }, [chadAllowance, amount]);

  const needsMonApproval = useMemo(() => {
    if (leverage <= 1 || !monAllowance || collateralNeeded <= 0) return false;
    return monAllowance < parseUnits(collateralNeeded.toString(), 18);
  }, [monAllowance, collateralNeeded, leverage]);

  const hasSufficientMon = useMemo(() => {
      if (leverage <= 1 || !monBalance) return true;
      return monBalance >= parseUnits(collateralNeeded.toString(), 18);
  }, [monBalance, collateralNeeded, leverage]);

  const houseEdge = houseEdgeData ? Number(houseEdgeData) : 5; // Default to 5%
  const potentialWin = (amount * leverage * (100 - houseEdge)) / 100;
  
  const handleQuickAmount = (percentage: QuickAmount) => {
    if (!chadBalance) return;
    const balanceNum = parseFloat(formatUnits(chadBalance, 18));
    const calculatedAmount = (balanceNum * percentage) / 100;
    setAmount(parseFloat(calculatedAmount.toFixed(2)));
  }

  const handleApprove = async (tokenAddress: `0x${string}`) => {
    await writeContractAsync({
        abi: erc20ABI,
        address: tokenAddress,
        functionName: 'approve',
        args: [CHADFLIP_CONTRACT_ADDRESS, maxUint256]
    });
  }

  const handleBet = async () => {
    if (needsChadApproval) {
      await handleApprove(CHAD_TOKEN_ADDRESS);
    } else if (needsMonApproval) {
      await handleApprove(MON_TOKEN_ADDRESS);
    } else {
      const amountBN = parseUnits(amount.toString(), 18);
      await writeContractAsync({
        abi: chadFlipContractABI,
        address: CHADFLIP_CONTRACT_ADDRESS,
        functionName: 'placeBet',
        args: [CHAD_TOKEN_ADDRESS, amountBN, BigInt(leverage), direction === 'UP']
      });
      onPlaceBet({ direction, leverage, duration, amount, entryPrice: currentPrice });
    }
  }
  
  const isButtonDisabled = !isConnected || isConfirming || isTxLoading || !amount || amount <= 0 || (leverage > 1 && !hasSufficientMon);
  
  const getButtonText = () => {
      if (!isConnected) return 'CONNECT WALLET';
      if (isConfirming || isTxLoading) return 'PROCESSING...';
      if (needsChadApproval) return 'APPROVE CHAD';
      if (needsMonApproval) return 'APPROVE MON';
      return 'PLACE BET';
  }

  return (
    <Card className="p-4 md:p-6 space-y-6">
       <h2 className="text-lg font-bold text-center text-brand tracking-[0.2em] mb-2">PLACE YOUR BET</h2>
      <div className="grid grid-cols-2 gap-3">
        <button
            onClick={() => setDirection('UP')}
            className={`py-4 text-sm font-bold flex items-center justify-center space-x-2 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                direction === 'UP' ? 'bg-brand text-black shadow-[0_0_20px_-5px_var(--glow-color)]' : 'bg-[#2D2D2D] text-secondary hover:bg-gray-700'
            }`}
        >
            <ArrowUp size={16} />
            <span>UP</span>
        </button>
        <button
            onClick={() => setDirection('DOWN')}
            className={`py-4 text-sm font-bold flex items-center justify-center space-x-2 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                direction === 'DOWN' ? 'bg-red-500 text-white shadow-[0_0_20px_-5px_rgba(239,68,68,0.5)]' : 'bg-[#2D2D2D] text-secondary hover:bg-gray-700'
            }`}
        >
            <ArrowDown size={16} />
            <span>DOWN</span>
        </button>
      </div>

      <div className="space-y-2">
          <label className="text-xs font-bold text-secondary tracking-wider block">LEVERAGE</label>
          <ButtonGroup<Leverage>
            selected={leverage}
            onSelect={setLeverage}
            options={[{value: 1, label: '1x'}, {value: 2, label: '2x'}, {value: 5, label: '5x'}, {value: 10, label: '10x'}]}
          />
      </div>
      <div className="space-y-2">
          <label className="text-xs font-bold text-secondary tracking-wider block">DURATION</label>
          <ButtonGroup<Duration>
            selected={duration}
            onSelect={setDuration}
            options={[{value: 15, label: '15s'}, {value: 30, label: '30s'}, {value: 45, label: '45s'}, {value: 60, label: '60s'}]}
          />
      </div>
       <div className="space-y-2">
          <label className="text-xs font-bold text-secondary tracking-wider block">QUICK AMOUNT</label>
          <QuickAmountButtonGroup
            onSelect={handleQuickAmount}
            options={[{value: 25, label: '25%'}, {value: 50, label: '50%'}, {value: 100, label: 'MAX'}]}
          />
      </div>
       <div className="space-y-2">
          <label className="text-xs font-bold text-secondary tracking-wider block" htmlFor="bet-amount">BET AMOUNT (IN CHAD)</label>
           <div className="relative">
             <input
                id="bet-amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value ? parseFloat(e.target.value) : 0)}
                placeholder="0.00"
                className="w-full bg-[#0D0E11] border border-border rounded-lg p-3 text-center text-xl font-mono text-primary focus:ring-1 focus:ring-brand focus:outline-none transition-shadow"
              />
           </div>
        </div>
      
      <div className="pt-2">
        <button 
          onClick={handleBet}
          disabled={isButtonDisabled}
          className={`w-full text-base font-bold py-4 rounded-lg transition-all duration-300 disabled:bg-[#2D2D2D] disabled:text-gray-600 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-100
            ${isConnected && !isButtonDisabled ? 'bg-brand text-black animate-glow-pulse' : 'bg-[#2D2D2D] text-gray-600'}
          `}
        >
          {getButtonText()}
        </button>
      </div>
      <div className="text-center text-xs space-y-1 pt-2 h-8">
        <p className="text-secondary">
          Potential Win: <span className="font-bold text-brand font-mono">{potentialWin.toFixed(2)} CHAD</span>
        </p>
        {leverage > 1 && <p className="text-secondary">
          Required Collateral: <span className="font-bold text-brand-purple font-mono">{collateralNeeded.toFixed(2)} MON</span>
        </p>}
        {!isConnected && <p className="text-yellow-500/80">Please connect your wallet to place a bet.</p>}
        {leverage > 1 && !hasSufficientMon && isConnected && <p className="text-red-500/80">Insufficient MON balance for collateral.</p>}
      </div>
    </Card>
  );
};

export default BettingForm;