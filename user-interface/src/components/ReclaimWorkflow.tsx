import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  IconButton,
  Collapse,
  TextField,
  InputAdornment,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  Calculate as CalculateIcon,
  Payment as PaymentIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Receipt as ReceiptIcon,
  ContentCopy as CopyIcon,
  AccountBalanceWallet as WalletIcon,
  AccountBalance as CKBIcon,
} from '@mui/icons-material';
import { NFT } from '../contracts/erc721';
import { reclaimApi, ContractCost, ReclaimBatch } from '../services/reclaimApi';
import { transferForReclaim, getReclaimAddress, getUserCKBBalance, transferForReclaimWithMethod, getCKBBalanceViaCCC } from '../services/ckbTransfer';
import { useWallet } from '../hooks/useWallet';

interface ReclaimWorkflowProps {
  selectedNFTs: NFT[];
  userAddress: string;
  onComplete?: () => void;
  onCancel?: () => void;
}

interface NFTCostInfo {
  nft: NFT;
  cost: number;
  contractCost?: ContractCost;
}

const ReclaimWorkflow: React.FC<ReclaimWorkflowProps> = ({
  selectedNFTs,
  userAddress,
  onComplete,
  onCancel
}) => {
  const { provider } = useWallet();
  const [activeStep, setActiveStep] = useState(0);
  const [nftCosts, setNftCosts] = useState<NFTCostInfo[]>([]);
  const [totalCost, setTotalCost] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [batch, setBatch] = useState<ReclaimBatch | null>(null);
  const [transferTxHash, setTransferTxHash] = useState<string | null>(null);
  const [userBalance, setUserBalance] = useState<string>('0');
  const [checkingBalance, setCheckingBalance] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'godwoken' | 'ckb'>('godwoken');

  const steps = [
    'Review Selected NFTs',
    'Calculate Costs',
    'Transfer CKB Payment',
    'Confirm Transaction',
    'Processing'
  ];

  useEffect(() => {
    if (activeStep === 1) {
      calculateCosts();
    }
    if (activeStep === 2) {
      checkUserBalance();
    }
  }, [activeStep, selectedNFTs, paymentMethod]);

  const checkUserBalance = async () => {
    setCheckingBalance(true);
    try {
      let balance: string;
      if (paymentMethod === 'ckb') {
        // For CKB method, use CCC library to get balance of omni-lock address
        balance = await getCKBBalanceViaCCC(userAddress);
      } else {
        // For retiring Godwoken method, get L1 CKB balance from Godwoken provider
        if (provider) {
          const { LightGodwokenProvider, EthereumProvider, GodwokenNetwork, GodwokenVersion } = await import('light-godwoken');
          const { formatUnit } = await import('@ckb-lumos/lumos/utils');

          const isMainnet = process.env.REACT_APP_CKB_NETWORK === 'mainnet';

          const godwokenProvider = new LightGodwokenProvider({
            ethAddress: userAddress,
            ethereum: EthereumProvider.fromWeb3((window as any).ethereum),
            network: isMainnet ? GodwokenNetwork.Mainnet : GodwokenNetwork.Testnet,
            version: GodwokenVersion.V1,
          });

          const godwokenBalance = await godwokenProvider.getL1CkbBalance();
          balance = formatUnit(godwokenBalance.toString(), 8);
        } else {
          balance = '0';
        }
      }
      setUserBalance(balance);
    } catch (error) {
      console.error('Failed to check user balance:', error);
      setUserBalance('0');
    } finally {
      setCheckingBalance(false);
    }
  };

  const calculateCosts = async () => {
    setLoading(true);
    setError(null);

    try {
      const costPromises = selectedNFTs.map(async (nft) => {
        try {
          const costData = await reclaimApi.calculateCost(nft.contractAddress, 1);
          const contractCost = await reclaimApi.getContractCost(nft.contractAddress);

          return {
            nft,
            cost: costData.total_cost_ckb,
            contractCost
          };
        } catch (error) {
          console.warn(`Failed to get cost for NFT ${nft.contractAddress}:${nft.tokenId}:`, error);
          return {
            nft,
            cost: 0,
            contractCost: undefined
          };
        }
      });

      const costs = await Promise.all(costPromises);
      const validCosts = costs.filter(cost => cost.cost > 0);

      setNftCosts(validCosts);
      setTotalCost(validCosts.reduce((sum, cost) => sum + cost.cost, 0));

      if (validCosts.length !== selectedNFTs.length) {
        setError(`Warning: ${selectedNFTs.length - validCosts.length} NFTs cannot be reclaimed (contract not configured for reclaim)`);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to calculate costs');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleTransferCKB = async () => {
    if (!provider && paymentMethod === 'godwoken') {
      setError('Wallet provider not available');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Prepare reclaim IDs for witness data (for CKB method)
      const reclaimIds = selectedNFTs.map(nft => `${nft.contractAddress}:${nft.tokenId}`);

      let godwokenProvider = null;
      if (paymentMethod === 'godwoken' && provider) {
        // Create Godwoken provider for retiring Godwoken address transfers
        const { LightGodwokenProvider, EthereumProvider, GodwokenNetwork, GodwokenVersion } = await import('light-godwoken');
        const isMainnet = process.env.REACT_APP_CKB_NETWORK === 'mainnet';

        godwokenProvider = new LightGodwokenProvider({
          ethAddress: userAddress,
          ethereum: EthereumProvider.fromWeb3((window as any).ethereum),
          network: isMainnet ? GodwokenNetwork.Mainnet : GodwokenNetwork.Testnet,
          version: GodwokenVersion.V1,
        });
      }

      // Use the new unified transfer method that supports both payment types
      const txHash = await transferForReclaimWithMethod(
        paymentMethod,
        godwokenProvider,
        userAddress,
        totalCost,
        { reclaimIds }
      );

      setTransferTxHash(txHash);
      handleNext();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to transfer CKB');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      // Could add a toast notification here
    });
  };

  const submitReclaim = async () => {
    if (!transferTxHash) {
      setError('CKB transfer must be completed before submitting reclaim');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const reclaimRequest = {
        user_address: userAddress,
        nft_requests: nftCosts.map(({ nft }) => ({
          contract_address: nft.contractAddress,
          token_id: nft.tokenId
        }))
      };

      const result = await reclaimApi.createBatchReclaim(reclaimRequest);
      setBatch(result.batch);
      handleNext();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to submit reclaim');
    } finally {
      setLoading(false);
    }
  };

  const getStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="body1" gutterBottom>
              You have selected {selectedNFTs.length} NFTs for reclaim:
            </Typography>
            <Box sx={{ maxHeight: 300, overflow: 'auto', mt: 2 }}>
              {selectedNFTs.map((nft, index) => (
                <Card key={`${nft.contractAddress}-${nft.tokenId}`} sx={{ mb: 1 }}>
                  <CardContent sx={{ py: 1 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {nft.metadata?.name || `${nft.contractSymbol} #${nft.tokenId}`}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {nft.contractName} • Token ID: {nft.tokenId}
                        </Typography>
                      </Box>
                      <Chip label={nft.contractSymbol} size="small" />
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="body1" gutterBottom>
              Reclaim costs for your selected NFTs:
            </Typography>

            {loading ? (
              <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                <TableContainer component={Paper} sx={{ mt: 2 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>NFT</TableCell>
                        <TableCell>Contract</TableCell>
                        <TableCell align="right">Cost (CKB)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {nftCosts.map(({ nft, cost }) => (
                        <TableRow key={`${nft.contractAddress}-${nft.tokenId}`}>
                          <TableCell>
                            <Typography variant="body2">
                              {nft.metadata?.name || `Token #${nft.tokenId}`}
                            </Typography>
                          </TableCell>
                          <TableCell>{nft.contractName}</TableCell>
                          <TableCell align="right">
                            <Chip label={`${cost} CKB`} size="small" color="primary" />
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={2}>
                          <Typography variant="h6">Total Cost:</Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="h6" color="primary">
                            {totalCost} CKB
                          </Typography>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>

                {nftCosts.length > 0 && (
                  <Alert severity="info" sx={{ mt: 2 }}>
                    <strong>Note:</strong> This is a demonstration. In a real implementation,
                    you would proceed to connect with the actual reclaim contract and pay the required CKB.
                  </Alert>
                )}
              </>
            )}
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="body1" gutterBottom>
              Transfer {totalCost} CKB to complete the reclaim process:
            </Typography>

            <Alert severity="info" sx={{ mt: 2, mb: 3 }}>
              You need to transfer the required CKB amount to our reclaim address before proceeding.
            </Alert>

            {/* Payment Method Selection */}
            <Box sx={{ mb: 3, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
              <FormControl>
                <FormLabel component="legend">
                  <Typography variant="h6" gutterBottom>
                    Choose Payment Method
                  </Typography>
                </FormLabel>
                <RadioGroup
                  row
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'godwoken' | 'ckb')}
                >
                  <FormControlLabel
                    value="godwoken"
                    control={<Radio />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', py: 1 }}>
                        <WalletIcon sx={{ mr: 1 }} />
                        <Box>
                          <Typography variant="body1" fontWeight="medium">
                            Retiring Godwoken Address
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Transfer CKB from your old Godwoken L2 address
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                  <FormControlLabel
                    value="ckb"
                    control={<Radio />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', py: 1 }}>
                        <CKBIcon sx={{ mr: 1 }} />
                        <Box>
                          <Typography variant="body1" fontWeight="medium">
                            CKB MetaMask Signing
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Transfer using MetaMask to sign CKB transactions
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                </RadioGroup>
              </FormControl>
            </Box>

            {/* User Balance */}
            <Box sx={{ mb: 3, p: 2, backgroundColor: '#f8f9fa', borderRadius: 1 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                <Typography variant="h6">
                  <WalletIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Your CKB Balance
                </Typography>
                {checkingBalance ? (
                  <CircularProgress size={20} />
                ) : (
                  <Typography variant="h6" color="primary">
                    {userBalance} CKB
                  </Typography>
                )}
              </Box>

              {parseFloat(userBalance) < totalCost && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  Insufficient balance. You need {totalCost} CKB but only have {userBalance} CKB.
                </Alert>
              )}
            </Box>

            {/* Transfer Details */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Automatic Transfer
              </Typography>

              <Alert severity="info" sx={{ mb: 2 }}>
                {paymentMethod === 'godwoken'
                  ? 'Click "Transfer CKB" to transfer CKB from your retiring Godwoken L2 address using MetaMask.'
                  : 'Click "Transfer CKB" to use MetaMask signing to create and broadcast a CKB transaction directly to Layer 1.'
                }
              </Alert>

              <Box sx={{ p: 2, backgroundColor: '#f8f9fa', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Transfer Details:
                </Typography>
                <Typography variant="body1">
                  <strong>Amount:</strong> {totalCost} CKB
                </Typography>
                <Typography variant="body1" sx={{ wordBreak: 'break-all' }}>
                  <strong>To:</strong> {getReclaimAddress()}
                </Typography>
                <Typography variant="body1">
                  <strong>Method:</strong> {paymentMethod === 'godwoken' ? 'Retiring Godwoken L2' : 'CKB L1 via MetaMask'}
                </Typography>
              </Box>
            </Box>

            {transferTxHash && (
              <Alert severity="success" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Transfer Successful!</strong>
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                  Transaction Hash: {transferTxHash}
                </Typography>
              </Alert>
            )}
          </Box>
        );

      case 3:
        return (
          <Box>
            <Typography variant="body1" gutterBottom>
              Please confirm your reclaim transaction:
            </Typography>

            <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="h6" gutterBottom>Transaction Summary</Typography>
              <Divider sx={{ mb: 2 }} />

              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography>Number of NFTs:</Typography>
                <Typography fontWeight="bold">{nftCosts.length}</Typography>
              </Box>

              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography>Total Cost:</Typography>
                <Typography fontWeight="bold" color="primary">{totalCost} CKB</Typography>
              </Box>

              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography>User Address:</Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                  {userAddress.slice(0, 6)}...{userAddress.slice(-4)}
                </Typography>
              </Box>

              {transferTxHash && (
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography>CKB Transfer:</Typography>
                  <Typography variant="body2" color="success.main" fontWeight="bold">
                    ✅ Completed
                  </Typography>
                </Box>
              )}

              <Button
                onClick={() => setExpanded(!expanded)}
                endIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                size="small"
                sx={{ mt: 1 }}
              >
                {expanded ? 'Hide' : 'Show'} NFT Details
              </Button>

              <Collapse in={expanded}>
                <Box sx={{ mt: 2 }}>
                  {nftCosts.map(({ nft, cost }) => (
                    <Box key={`${nft.contractAddress}-${nft.tokenId}`} sx={{ mb: 1, p: 1, backgroundColor: 'white', borderRadius: 1 }}>
                      <Typography variant="body2">
                        <strong>{nft.metadata?.name || `Token #${nft.tokenId}`}</strong> - {cost} CKB
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {nft.contractAddress}:{nft.tokenId}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Collapse>
            </Box>

            <Alert severity="warning" sx={{ mt: 2 }}>
              Please verify all details before proceeding. This action cannot be undone.
            </Alert>
          </Box>
        );

      case 4:
        return (
          <Box textAlign="center">
            {batch ? (
              <>
                <CheckCircleIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Reclaim Request Submitted Successfully!
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Batch ID: {batch.id}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Status: {batch.status}
                </Typography>
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Your reclaim request has been submitted and is being processed.
                  You will be notified when the transaction is complete.
                </Typography>

                <Box sx={{ mt: 3, p: 2, backgroundColor: '#f0f7ff', borderRadius: 1 }}>
                  <Typography variant="body2">
                    <strong>Next Steps:</strong>
                  </Typography>
                  <Typography variant="body2">
                    1. Monitor your request status in the Reclaim History section
                  </Typography>
                  <Typography variant="body2">
                    2. You will receive a transaction hash once processing is complete
                  </Typography>
                  <Typography variant="body2">
                    3. Your CKB will be transferred to your address after successful reclaim
                  </Typography>
                </Box>
              </>
            ) : (
              <>
                <CircularProgress sx={{ mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Processing Reclaim Request...
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Please wait while we submit your reclaim request.
                </Typography>
              </>
            )}
          </Box>
        );

      default:
        return 'Unknown step';
    }
  };

  return (
    <Box>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" mb={3}>
            <AssignmentIcon sx={{ mr: 1 }} />
            <Typography variant="h5">NFT Reclaim Workflow</Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Stepper activeStep={activeStep} orientation="vertical">
            {steps.map((label, index) => (
              <Step key={label}>
                <StepLabel
                  optional={
                    index === steps.length - 1 && (
                      <Typography variant="caption">Last step</Typography>
                    )
                  }
                >
                  {label}
                </StepLabel>
                <StepContent>
                  {getStepContent(index)}
                  <Box sx={{ mb: 2, mt: 2 }}>
                    <Button
                      variant="contained"
                      onClick={
                        index === 2 ? handleTransferCKB :
                        index === steps.length - 2 ? submitReclaim :
                        handleNext
                      }
                      disabled={
                        loading ||
                        (index === 1 && nftCosts.length === 0) ||
                        (index === 2 && paymentMethod === 'godwoken' && parseFloat(userBalance) < totalCost) ||
                        (index === 3 && !transferTxHash)
                      }
                      sx={{ mt: 1, mr: 1 }}
                    >
                      {loading ? (
                        <CircularProgress size={20} />
                      ) : (
                        index === 2 ? 'Transfer CKB' :
                        index === steps.length - 2 ? 'Submit Reclaim' :
                        'Continue'
                      )}
                    </Button>
                    <Button
                      disabled={index === 0 || loading}
                      onClick={index === steps.length - 1 ? onComplete : handleBack}
                      sx={{ mt: 1, mr: 1 }}
                    >
                      {index === steps.length - 1 ? 'Finish' : 'Back'}
                    </Button>
                    {index < steps.length - 1 && (
                      <Button
                        onClick={onCancel}
                        color="secondary"
                        sx={{ mt: 1 }}
                      >
                        Cancel
                      </Button>
                    )}
                  </Box>
                </StepContent>
              </Step>
            ))}
          </Stepper>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ReclaimWorkflow;