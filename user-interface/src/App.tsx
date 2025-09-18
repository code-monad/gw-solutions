import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Container, Typography, Box, Tabs, Tab, Button } from '@mui/material';
import Header from './components/Header';
import NFTGallery from './components/NFTGallery';
import DevSettings from './components/DevSettings';
import ContractManager from './components/ContractManager';
import ReclaimWorkflow from './components/ReclaimWorkflow';
import { useWallet } from './hooks/useWallet';
import { NFT } from './contracts/erc721';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const App: React.FC = () => {
  const [tabValue, setTabValue] = React.useState(0);
  const [nftGalleryLoaded, setNftGalleryLoaded] = React.useState(false);
  const nftGalleryRef = React.useRef<{ refetch: () => void; getSelectedNFTs: () => NFT[]; clearSelection: () => void } | null>(null);
  const [selectedNFTs, setSelectedNFTs] = React.useState<NFT[]>([]);
  const [reclaimMode, setReclaimMode] = React.useState(false);
  const { account, provider, isDevelopmentMode, pretendAddress, isConnected } = useWallet();

  // Auto-load NFT gallery when user connects (but with a small delay to not block initial render)
  React.useEffect(() => {
    if (isConnected && !nftGalleryLoaded) {
      setTimeout(() => {
        setNftGalleryLoaded(true);
      }, 2000); // 2 second delay after connection
    }
  }, [isConnected, nftGalleryLoaded]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    // Lazy load NFT gallery when user clicks on NFT Gallery tab
    if (newValue === 0 && !nftGalleryLoaded) {
      setNftGalleryLoaded(true);
    }
    // Exit reclaim mode when switching tabs
    if (reclaimMode) {
      setReclaimMode(false);
      setSelectedNFTs([]);
      nftGalleryRef.current?.clearSelection();
    }
  };

  const handleStartReclaim = () => {
    setReclaimMode(true);
    setTabValue(0); // Switch to NFT gallery tab
    if (!nftGalleryLoaded) {
      setNftGalleryLoaded(true);
    }
  };

  const handleCancelReclaim = () => {
    setReclaimMode(false);
    setSelectedNFTs([]);
    nftGalleryRef.current?.clearSelection();
  };

  const handleProceedWithReclaim = () => {
    const selected = nftGalleryRef.current?.getSelectedNFTs() || [];
    setSelectedNFTs(selected);
    setTabValue(2); // Switch to reclaim tab
  };

  const handleReclaimComplete = () => {
    setReclaimMode(false);
    setSelectedNFTs([]);
    nftGalleryRef.current?.clearSelection();
    setTabValue(0); // Return to gallery
  };

  const handleSelectionChange = (nfts: NFT[]) => {
    setSelectedNFTs(nfts);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {/* Header with wallet connection */}
      <Header />

      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', my: 4 }}>
          <Typography variant="h3" component="h1" gutterBottom>
            Godwoken Sunset reclaim example demo
          </Typography>
          <Typography variant="h6" color="text.secondary">
            {isConnected
              ? "Explore your NFT collection and manage your assets"
              : "Connect your wallet to get started"
            }
          </Typography>
        </Box>

        {/* Development Settings - Only show if connected */}
        {isConnected }

        {/* Main Content - Only show if connected */}
        {isConnected ? (
          <>
            {/* Reclaim Mode Header */}
            {reclaimMode && (
              <Box sx={{ mb: 3, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1, border: '1px solid #1976d2' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="h6" color="primary">
                      🔄 Reclaim Mode Active
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Select NFTs you want to reclaim and proceed to calculate costs
                    </Typography>
                  </Box>
                  <Box display="flex" gap={1}>
                    {selectedNFTs.length > 0 && (
                      <Button
                        variant="contained"
                        onClick={handleProceedWithReclaim}
                        size="small"
                      >
                        Proceed with {selectedNFTs.length} NFT{selectedNFTs.length > 1 ? 's' : ''}
                      </Button>
                    )}
                    <Button
                      variant="outlined"
                      onClick={handleCancelReclaim}
                      size="small"
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              </Box>
            )}

            {/* Start Reclaim Button */}
            {!reclaimMode && (
              <Box sx={{ mb: 3, textAlign: 'center' }}>
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={handleStartReclaim}
                  size="large"
                  sx={{ px: 4, py: 1.5 }}
                >
                  🔄 Start NFT Reclaim
                </Button>
              </Box>
            )}

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <Tabs value={tabValue} onChange={handleTabChange} aria-label="dapp tabs">
                <Tab label="NFT Gallery" />
                <Tab label="Contract Settings" />
                <Tab label="Reclaim Workflow" disabled={!reclaimMode || selectedNFTs.length === 0} />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              {nftGalleryLoaded ? (
                <NFTGallery
                  account={account}
                  provider={provider}
                  autoLoad={true}
                  selectionMode={reclaimMode}
                  onSelectionChange={handleSelectionChange}
                  ref={nftGalleryRef}
                />
              ) : (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    Loading NFT Gallery...
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Click here to load your NFT collection
                  </Typography>
                  <Button
                    variant="contained"
                    sx={{ mt: 2 }}
                    onClick={() => setNftGalleryLoaded(true)}
                  >
                    Load NFT Gallery
                  </Button>
                </Box>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              <ContractManager
                onRefreshNFTs={() => nftGalleryRef.current?.refetch?.()}
              />
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
              {reclaimMode && selectedNFTs.length > 0 && account ? (
                <ReclaimWorkflow
                  selectedNFTs={selectedNFTs}
                  userAddress={account}
                  onComplete={handleReclaimComplete}
                  onCancel={handleCancelReclaim}
                />
              ) : (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No NFTs Selected for Reclaim
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Please select NFTs from the gallery and start the reclaim process.
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={handleStartReclaim}
                    sx={{ mt: 2 }}
                  >
                    Start Reclaim Process
                  </Button>
                </Box>
              )}
            </TabPanel>
          </>
        ) : (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h5" color="text.secondary" gutterBottom>
              Get Started
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
              Connect your MetaMask wallet using the button in the top-right corner to access all features.
            </Typography>
            <Box sx={{
              backgroundColor: '#f5f5f5',
              borderRadius: '12px',
              p: 3,
              maxWidth: 600,
              mx: 'auto'
            }}>
              <Typography variant="h6" gutterBottom>
                This is an example of nervape's reclaim workflow
              </Typography>
            </Box>
          </Box>
        )}
      </Container>
    </ThemeProvider>
  );
};

export default App;