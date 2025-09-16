import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Chip,
  Switch,
  FormControlLabel,
} from '@mui/material';
import { Code as CodeIcon } from '@mui/icons-material';

interface DevSettingsProps {
  isDevelopmentMode: boolean;
  currentPretendAddress: string | null | undefined;
}

const DevSettings: React.FC<DevSettingsProps> = ({
  isDevelopmentMode,
  currentPretendAddress
}) => {
  const [newAddress, setNewAddress] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const handleSetPretendAddress = () => {
    if (!newAddress.trim()) return;

    // Create a new .env content
    const envContent = `# Development Settings
# Set this to pretend to be another address for testing
REACT_APP_DEV_PRETEND_ADDRESS=${newAddress.trim()}

# Set to true to enable development features
REACT_APP_DEV_MODE=true`;

    // Show instructions to user
    alert(`To set the pretend address, update your .env file with:
REACT_APP_DEV_PRETEND_ADDRESS=${newAddress.trim()}

Then restart the development server with: yarn start`);

    setNewAddress('');
  };

  const handleClearPretendAddress = () => {
    alert(`To clear the pretend address, remove or comment out this line in your .env file:
REACT_APP_DEV_PRETEND_ADDRESS=

Then restart the development server with: yarn start`);
  };

  if (!isDevelopmentMode) {
    return null;
  }

  return (
    <Card sx={{ mb: 3, border: '2px dashed orange' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <CodeIcon color="warning" />
          <Typography variant="h6" color="warning.main">
            Development Mode
          </Typography>
          <Chip label="DEV" color="warning" size="small" />
        </Box>

        <Alert severity="warning" sx={{ mb: 2 }}>
          You're in development mode. This allows testing with different addresses.
        </Alert>

        <FormControlLabel
          control={
            <Switch
              checked={showSettings}
              onChange={(e) => setShowSettings(e.target.checked)}
            />
          }
          label="Show Development Settings"
        />

        {showSettings && (
          <Box sx={{ mt: 2 }}>
            {currentPretendAddress && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Current Pretend Address:</strong>
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: 'monospace',
                    backgroundColor: 'grey.100',
                    p: 1,
                    borderRadius: 1,
                    wordBreak: 'break-all'
                  }}
                >
                  {currentPretendAddress}
                </Typography>
                <Button
                  size="small"
                  onClick={handleClearPretendAddress}
                  color="warning"
                  sx={{ mt: 1 }}
                >
                  Clear Pretend Address
                </Button>
              </Box>
            )}

            <Typography variant="body2" gutterBottom>
              <strong>Set Pretend Address:</strong>
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <TextField
                label="Address (0x...)"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="0x1234567890abcdef1234567890abcdef12345678"
                size="small"
                sx={{ flexGrow: 1 }}
              />
              <Button
                onClick={handleSetPretendAddress}
                disabled={!newAddress.trim()}
                variant="contained"
                color="warning"
                size="small"
              >
                Set
              </Button>
            </Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              Setting a pretend address requires restarting the development server.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default DevSettings;