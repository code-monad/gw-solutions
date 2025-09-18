import React, { useState, forwardRef, useImperativeHandle } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardMedia,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
  FormControlLabel,
  Badge,
  Fab,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Add as AddIcon,
  OpenInNew as OpenInNewIcon,
  Image as ImageIcon,
  Search as SearchIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as RadioButtonUncheckedIcon,
  Assignment as AssignmentIcon,
  Lock as LockIcon,
  Done as DoneIcon,
  Pending as PendingIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useNFTs } from '../hooks/useNFTs';
import { NFT } from '../contracts/erc721';
import { ethers } from 'ethers';
import { reclaimApi } from '../services/reclaimApi';

interface NFTGalleryProps {
  account: string | null;
  provider: ethers.BrowserProvider | null;
  autoLoad?: boolean;
  selectionMode?: boolean;
  onSelectionChange?: (selectedNFTs: NFT[]) => void;
}

export interface NFTGalleryRef {
  refetch: () => void;
  getSelectedNFTs: () => NFT[];
  clearSelection: () => void;
}

const NFTCard: React.FC<{
  nft: NFT;
  selectionMode?: boolean;
  isSelected?: boolean;
  isReclaimed?: boolean;
  reclaimStatus?: string;
  onSelectionChange?: (nft: NFT, selected: boolean) => void;
}> = ({ nft, selectionMode = false, isSelected = false, isReclaimed = false, reclaimStatus, onSelectionChange }) => {
  const [imageError, setImageError] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const handleImageError = () => {
    setImageError(true);
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const openGwscan = () => {
    const gwscanUrl = `https://v1.gwscan.com/nft-item/${nft.contractAddress}/${nft.tokenId}`;
    window.open(gwscanUrl, '_blank');
  };

  const handleCardClick = () => {
    if (selectionMode && onSelectionChange && !isReclaimed) {
      onSelectionChange(nft, !isSelected);
    }
  };

  const handleCheckboxChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (onSelectionChange && !isReclaimed) {
      onSelectionChange(nft, event.target.checked);
    }
  };

  const getReclaimStatusIcon = () => {
    if (!reclaimStatus) return null;

    switch (reclaimStatus) {
      case 'completed':
        return <DoneIcon sx={{ color: 'success.main', fontSize: 20 }} />;
      case 'processing':
        return <PendingIcon sx={{ color: 'warning.main', fontSize: 20 }} />;
      case 'failed':
        return <ErrorIcon sx={{ color: 'error.main', fontSize: 20 }} />;
      case 'pending':
        return <PendingIcon sx={{ color: 'info.main', fontSize: 20 }} />;
      default:
        return null;
    }
  };

  const getReclaimStatusLabel = () => {
    if (!reclaimStatus) return null;

    const labels = {
      completed: 'Reclaimed',
      processing: 'Processing',
      failed: 'Failed',
      pending: 'Pending'
    };

    return labels[reclaimStatus as keyof typeof labels] || reclaimStatus;
  };

  const getReclaimStatusColor = () => {
    if (!reclaimStatus) return 'default';

    const colors = {
      completed: 'success',
      processing: 'warning',
      failed: 'error',
      pending: 'info'
    };

    return colors[reclaimStatus as keyof typeof colors] || 'default';
  };

  return (
    <>
      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          cursor: selectionMode && !isReclaimed ? 'pointer' : 'default',
          border: isSelected ? '2px solid #1976d2' :
                  isReclaimed ? '2px solid #ccc' : '1px solid #e0e0e0',
          backgroundColor: isSelected ? '#f3f7ff' :
                           isReclaimed ? '#f5f5f5' : 'white',
          position: 'relative',
          opacity: isReclaimed ? 0.7 : 1,
          '&:hover': selectionMode && !isReclaimed ? {
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            transform: 'translateY(-2px)',
            transition: 'all 0.2s ease-in-out'
          } : {}
        }}
        onClick={handleCardClick}
      >
        {/* Reclaim Status Badge */}
        {reclaimStatus && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              zIndex: 2,
            }}
          >
            <Chip
              icon={getReclaimStatusIcon() || undefined}
              label={getReclaimStatusLabel()}
              size="small"
              color={getReclaimStatusColor() as any}
              sx={{
                fontSize: '0.7rem',
                height: '24px',
                backgroundColor: isReclaimed ? 'rgba(76, 175, 80, 0.1)' : undefined
              }}
            />
          </Box>
        )}

        {selectionMode && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 1,
              backgroundColor: 'rgba(255,255,255,0.9)',
              borderRadius: '50%',
              padding: '4px'
            }}
          >
            {isReclaimed ? (
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  backgroundColor: '#ccc'
                }}
              >
                <LockIcon sx={{ color: '#666', fontSize: 20 }} />
              </Box>
            ) : (
              <Checkbox
                checked={isSelected}
                onChange={handleCheckboxChange}
                icon={<RadioButtonUncheckedIcon />}
                checkedIcon={<CheckCircleIcon />}
                size="small"
                sx={{
                  color: '#1976d2',
                  '&.Mui-checked': {
                    color: '#1976d2',
                  },
                }}
              />
            )}
          </Box>
        )}
        <CardMedia
          sx={{
            height: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'grey.100',
          }}
        >
          {!imageError && nft.imageUrl ? (
            <Box
              component="img"
              src={nft.imageUrl}
              alt={nft.metadata?.name || `Token ${nft.tokenId}`}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              onError={handleImageError}
            />
          ) : (
            <ImageIcon sx={{ fontSize: 64, color: 'grey.400' }} />
          )}
        </CardMedia>

        <CardContent sx={{ flexGrow: 1 }}>
          <Typography variant="h6" component="h3" gutterBottom noWrap>
            {nft.metadata?.name || `${nft.contractSymbol} #${nft.tokenId}`}
          </Typography>

          <Typography variant="body2" color="text.secondary" gutterBottom>
            {nft.contractName} ({nft.contractSymbol})
          </Typography>

          <Typography variant="caption" color="text.secondary" display="block">
            Token ID: {nft.tokenId}
          </Typography>

          <Typography variant="caption" color="text.secondary" display="block">
            Contract: {truncateAddress(nft.contractAddress)}
          </Typography>

          {nft.metadata?.description && (
            <Typography
              variant="body2"
              sx={{
                mt: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {nft.metadata.description}
            </Typography>
          )}

          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Button
              size="small"
              onClick={() => setDetailsOpen(true)}
              variant="outlined"
            >
              Details
            </Button>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <IconButton
                size="small"
                onClick={openGwscan}
                title="View on Gwscan"
                sx={{ color: '#1976d2' }}
              >
                <SearchIcon />
              </IconButton>
              {nft.metadata?.external_url && (
                <IconButton
                  size="small"
                  onClick={() => window.open(nft.metadata?.external_url, '_blank')}
                  title="View external link"
                >
                  <OpenInNewIcon />
                </IconButton>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {nft.metadata?.name || `${nft.contractSymbol} #${nft.tokenId}`}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Box
                sx={{
                  width: '100%',
                  height: 300,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'grey.100',
                  borderRadius: 1,
                }}
              >
                {!imageError && nft.imageUrl ? (
                  <Box
                    component="img"
                    src={nft.imageUrl}
                    alt={nft.metadata?.name || `Token ${nft.tokenId}`}
                    sx={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      objectFit: 'contain',
                    }}
                    onError={handleImageError}
                  />
                ) : (
                  <ImageIcon sx={{ fontSize: 64, color: 'grey.400' }} />
                )}
              </Box>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" gutterBottom>
                Details
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Collection:</strong> {nft.contractName}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Symbol:</strong> {nft.contractSymbol}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Token ID:</strong> {nft.tokenId}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Contract:</strong> {nft.contractAddress}
              </Typography>
              {nft.metadata?.description && (
                <Typography variant="body2" sx={{ mt: 2 }}>
                  <strong>Description:</strong><br />
                  {nft.metadata.description}
                </Typography>
              )}
              {nft.metadata?.attributes && nft.metadata.attributes.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" gutterBottom>
                    <strong>Attributes:</strong>
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {nft.metadata.attributes.map((attr, index) => (
                      <Chip
                        key={index}
                        label={`${attr.trait_type}: ${attr.value}`}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={openGwscan}
            startIcon={<SearchIcon />}
            variant="outlined"
            sx={{ color: '#1976d2', borderColor: '#1976d2' }}
          >
            View on Gwscan
          </Button>
          {nft.metadata?.external_url && (
            <Button
              onClick={() => window.open(nft.metadata?.external_url, '_blank')}
              startIcon={<OpenInNewIcon />}
            >
              View External
            </Button>
          )}
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

const NFTGallery = forwardRef<NFTGalleryRef, NFTGalleryProps>(({
  account,
  provider,
  autoLoad = true,
  selectionMode = false,
  onSelectionChange
}, ref) => {
  const { nfts, loading, error, refetch, fetchFromAddress } = useNFTs(account, provider, autoLoad);
  const [newContractAddress, setNewContractAddress] = useState('');
  const [addingContract, setAddingContract] = useState(false);
  const [selectedNFTs, setSelectedNFTs] = useState<NFT[]>([]);
  const [reclaimStatuses, setReclaimStatuses] = useState<{ [key: string]: { isReclaimed: boolean; status?: string } }>({});
  const [checkingStatuses, setCheckingStatuses] = useState(false);

  useImperativeHandle(ref, () => ({
    refetch: () => {
      refetch();
      checkReclaimStatuses();
    },
    getSelectedNFTs: () => selectedNFTs,
    clearSelection: () => {
      setSelectedNFTs([]);
      onSelectionChange?.([]);
    }
  }));

  // Check reclaim statuses when NFTs change or when entering selection mode
  React.useEffect(() => {
    if (nfts.length > 0 && account && selectionMode) {
      checkReclaimStatuses();
    }
  }, [nfts, account, selectionMode]);

  const checkReclaimStatuses = async () => {
    if (!account || nfts.length === 0) return;

    setCheckingStatuses(true);
    try {
      const nftList = nfts.map(nft => ({
        contractAddress: nft.contractAddress,
        tokenId: nft.tokenId
      }));

      const statuses = await reclaimApi.checkNFTReclaimStatus(account, nftList);
      setReclaimStatuses(statuses);
    } catch (error) {
      console.error('Failed to check reclaim statuses:', error);
    } finally {
      setCheckingStatuses(false);
    }
  };

  const handleAddContract = async () => {
    if (!newContractAddress.trim()) return;

    setAddingContract(true);
    try {
      await fetchFromAddress(newContractAddress.trim());
      setNewContractAddress('');
    } finally {
      setAddingContract(false);
    }
  };

  const handleNFTSelection = (nft: NFT, selected: boolean) => {
    const nftKey = `${nft.contractAddress}-${nft.tokenId}`;
    const reclaimStatus = reclaimStatuses[nftKey];

    // Don't allow selection of reclaimed NFTs
    if (reclaimStatus?.isReclaimed) return;

    let newSelection: NFT[];

    if (selected) {
      newSelection = [...selectedNFTs, nft];
    } else {
      newSelection = selectedNFTs.filter(
        selectedNft => !(selectedNft.contractAddress === nft.contractAddress && selectedNft.tokenId === nft.tokenId)
      );
    }

    setSelectedNFTs(newSelection);
    onSelectionChange?.(newSelection);
  };

  const isNFTSelected = (nft: NFT): boolean => {
    return selectedNFTs.some(
      selectedNft => selectedNft.contractAddress === nft.contractAddress && selectedNft.tokenId === nft.tokenId
    );
  };

  const isNFTReclaimed = (nft: NFT): boolean => {
    const nftKey = `${nft.contractAddress}-${nft.tokenId}`;
    return reclaimStatuses[nftKey]?.isReclaimed || false;
  };

  const getNFTReclaimStatus = (nft: NFT): string | undefined => {
    const nftKey = `${nft.contractAddress}-${nft.tokenId}`;
    return reclaimStatuses[nftKey]?.status;
  };

  const getSelectableNFTs = () => {
    return nfts.filter(nft => !isNFTReclaimed(nft));
  };

  const handleSelectAll = () => {
    const selectableNFTs = getSelectableNFTs();

    if (selectedNFTs.length === selectableNFTs.length) {
      // Deselect all
      setSelectedNFTs([]);
      onSelectionChange?.([]);
    } else {
      // Select all selectable NFTs
      setSelectedNFTs([...selectableNFTs]);
      onSelectionChange?.([...selectableNFTs]);
    }
  };

  if (!account) {
    return (
      <Card>
        <CardContent>
          <Alert severity="info">
            Please connect your wallet to view your NFT collection.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h5" component="h2">
            {selectionMode ? 'Select NFTs to Reclaim' : 'Godwoken ERC721 Assets'}
          </Typography>
          {selectionMode && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip
                label={`${selectedNFTs.length} selected`}
                color="primary"
                size="small"
              />
              {Object.values(reclaimStatuses).some(status => status.isReclaimed) && (
                <Chip
                  label={`${Object.values(reclaimStatuses).filter(status => status.isReclaimed).length} already reclaimed`}
                  color="success"
                  size="small"
                  variant="outlined"
                />
              )}
              {checkingStatuses && (
                <Chip
                  label="Checking status..."
                  size="small"
                  icon={<CircularProgress size={16} />}
                />
              )}
            </Box>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {selectionMode && getSelectableNFTs().length > 0 && (
            <Button
              onClick={handleSelectAll}
              variant="outlined"
              size="small"
              startIcon={selectedNFTs.length === getSelectableNFTs().length ? <RadioButtonUncheckedIcon /> : <CheckCircleIcon />}
              disabled={checkingStatuses}
            >
              {selectedNFTs.length === getSelectableNFTs().length ? 'Deselect All' : `Select All (${getSelectableNFTs().length})`}
            </Button>
          )}
          <Button
            startIcon={<RefreshIcon />}
            onClick={refetch}
            disabled={loading}
            variant="outlined"
            size="small"
          >
            Refresh
          </Button>
        </Box>
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
          {selectionMode
            ? getSelectableNFTs().length === 0 && nfts.length > 0
              ? "All your NFTs have already been reclaimed."
              : "Select NFTs you want to reclaim. Already reclaimed NFTs are marked and cannot be selected."
            : "All your NFTs are automatically loaded above."
          }
        </Typography>
      </Box>

      {loading && nfts.length === 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {nfts.length === 0 && !loading && !error && (
        <Alert severity="info">
          No NFTs found. Try adding a contract address above to fetch your NFTs.
        </Alert>
      )}

      {nfts.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
              lg: 'repeat(4, 1fr)',
            },
            gap: 3,
          }}
        >
          {nfts.map((nft, index) => (
            <Box key={`${nft.contractAddress}-${nft.tokenId}`}>
              <NFTCard
                nft={nft}
                selectionMode={selectionMode}
                isSelected={isNFTSelected(nft)}
                isReclaimed={isNFTReclaimed(nft)}
                reclaimStatus={getNFTReclaimStatus(nft)}
                onSelectionChange={handleNFTSelection}
              />
            </Box>
          ))}
        </Box>
      )}

      {loading && nfts.length > 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <CircularProgress size={24} />
        </Box>
      )}
    </Box>
  );
});

export default NFTGallery;