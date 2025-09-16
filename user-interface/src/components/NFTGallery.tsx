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
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Add as AddIcon,
  OpenInNew as OpenInNewIcon,
  Image as ImageIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useNFTs } from '../hooks/useNFTs';
import { NFT } from '../contracts/erc721';
import { ethers } from 'ethers';

interface NFTGalleryProps {
  account: string | null;
  provider: ethers.BrowserProvider | null;
  autoLoad?: boolean;
}

export interface NFTGalleryRef {
  refetch: () => void;
}

const NFTCard: React.FC<{ nft: NFT }> = ({ nft }) => {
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

  return (
    <>
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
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

const NFTGallery = forwardRef<NFTGalleryRef, NFTGalleryProps>(({ account, provider, autoLoad = true }, ref) => {
  const { nfts, loading, error, refetch, fetchFromAddress } = useNFTs(account, provider, autoLoad);
  const [newContractAddress, setNewContractAddress] = useState('');
  const [addingContract, setAddingContract] = useState(false);

  useImperativeHandle(ref, () => ({
    refetch
  }));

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
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5" component="h2">
          Godwoken ERC721 Assets
        </Typography>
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

      <Box sx={{ mb: 3 }}>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
          All your NFTs are automatically loaded above.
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
              <NFTCard nft={nft} />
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