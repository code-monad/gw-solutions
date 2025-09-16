import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Container, Typography, Box, Tabs, Tab } from '@mui/material';
import WalletConnect from './components/WalletConnect';
import NFTGallery from './components/NFTGallery';
import DevSettings from './components/DevSettings';
import { useWallet } from './hooks/useWallet';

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
  const { account, provider, isDevelopmentMode, pretendAddress } = useWallet();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', my: 4 }}>
          <Typography variant="h3" component="h1" gutterBottom>
            Godwoken DApp
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Connect your wallet and explore your NFT collection
          </Typography>
        </Box>

        <DevSettings
          isDevelopmentMode={isDevelopmentMode}
          currentPretendAddress={pretendAddress}
        />

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="dapp tabs">
            <Tab label="Wallet" />
            <Tab label="NFT Gallery" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <WalletConnect />
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <NFTGallery account={account} provider={provider} />
        </TabPanel>
      </Container>
    </ThemeProvider>
  );
};

export default App;