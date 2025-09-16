import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Switch,
  FormControlLabel,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Alert,
  Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Settings as SettingsIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useNFTContractConfig } from '../hooks/useNFTContractConfig';
import { NFTContractConfig } from '../config/nft-contracts';

interface ContractManagerProps {
  onRefreshNFTs?: () => void;
}

const ContractManager: React.FC<ContractManagerProps> = ({ onRefreshNFTs }) => {
  const {
    contracts,
    config,
    loading,
    toggleContract,
    addContract,
    removeContract,
    resetToDefaults,
  } = useNFTContractConfig();

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newContractForm, setNewContractForm] = useState({
    address: '',
    name: '',
    symbol: '',
    description: '',
  });

  const handleAddContract = () => {
    if (!newContractForm.address.trim() || !newContractForm.name.trim()) {
      return;
    }

    const success = addContract({
      address: newContractForm.address.trim(),
      name: newContractForm.name.trim(),
      symbol: newContractForm.symbol.trim() || 'UNKNOWN',
      description: newContractForm.description.trim(),
    });

    if (success) {
      setNewContractForm({ address: '', name: '', symbol: '', description: '' });
      setAddDialogOpen(false);
      onRefreshNFTs?.();
    }
  };

  const handleToggleContract = (address: string) => {
    toggleContract(address);
    onRefreshNFTs?.();
  };

  const handleRemoveContract = (address: string) => {
    const success = removeContract(address);
    if (success) {
      onRefreshNFTs?.();
    }
  };

  const enabledContracts = contracts.filter(c => c.enabled);
  const disabledContracts = contracts.filter(c => !c.enabled);

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Typography>Loading contract configuration...</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <SettingsIcon />
            <Typography variant="h6">NFT Contract Management</Typography>
          </Box>
          <Box display="flex" gap={1}>
            {config.ALLOW_CUSTOM_CONTRACTS && (
              <Button
                startIcon={<AddIcon />}
                variant="outlined"
                size="small"
                onClick={() => setAddDialogOpen(true)}
              >
                Add Contract
              </Button>
            )}
            <Button
              startIcon={<RefreshIcon />}
              variant="text"
              size="small"
              onClick={onRefreshNFTs}
            >
              Refresh NFTs
            </Button>
          </Box>
        </Box>

        {/* Configuration Status */}
        <Box mb={2}>
          <Alert
            severity={config.STRICT_FILTER ? 'info' : 'warning'}
            sx={{ mb: 1 }}
          >
            <Typography variant="body2">
              <strong>Filter Mode:</strong> {config.STRICT_FILTER ? 'Strict' : 'Permissive'}
              <br />
              {config.STRICT_FILTER
                ? 'Only NFTs from enabled contracts will be displayed.'
                : 'All NFTs will be displayed, but enabled contracts are prioritized.'}
            </Typography>
          </Alert>
          <Typography variant="caption" color="text.secondary">
            Enabled contracts: {enabledContracts.length} | Total contracts: {contracts.length}
          </Typography>
        </Box>

        {/* Enabled Contracts */}
        <Box mb={2}>
          <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold', color: 'success.main' }}>
            Enabled Contracts ({enabledContracts.length})
          </Typography>
          {enabledContracts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
              No contracts enabled. {config.STRICT_FILTER && 'No NFTs will be displayed.'}
            </Typography>
          ) : (
            <List dense>
              {enabledContracts.map((contract) => (
                <ListItem key={contract.address} divider>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {contract.name}
                        </Typography>
                        <Chip label={contract.symbol} size="small" color="primary" />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                          {contract.address}
                        </Typography>
                        {contract.description && (
                          <Typography variant="caption" display="block">
                            {contract.description}
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box display="flex" alignItems="center" gap={1}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={contract.enabled}
                            onChange={() => handleToggleContract(contract.address)}
                            size="small"
                          />
                        }
                        label=""
                        sx={{ m: 0 }}
                      />
                      {/* Only show delete for custom contracts */}
                      {!contract.address.startsWith('0xabd318eec719a1b38d4eafda0b7465ab16eb1641') && (
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveContract(contract.address)}
                          color="error"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </Box>

        {/* Disabled Contracts */}
        {disabledContracts.length > 0 && (
          <Box>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
              Disabled Contracts ({disabledContracts.length})
            </Typography>
            <List dense>
              {disabledContracts.map((contract) => (
                <ListItem key={contract.address} divider sx={{ opacity: 0.6 }}>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="body2">
                          {contract.name}
                        </Typography>
                        <Chip label={contract.symbol} size="small" variant="outlined" />
                      </Box>
                    }
                    secondary={
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {contract.address}
                      </Typography>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box display="flex" alignItems="center" gap={1}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={contract.enabled}
                            onChange={() => handleToggleContract(contract.address)}
                            size="small"
                          />
                        }
                        label=""
                        sx={{ m: 0 }}
                      />
                      {!contract.address.startsWith('0xabd318eec719a1b38d4eafda0b7465ab16eb1641') && (
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveContract(contract.address)}
                          color="error"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {/* Reset Button */}
        <Box mt={2} pt={2} sx={{ borderTop: '1px solid #e0e0e0' }}>
          <Button
            variant="text"
            size="small"
            onClick={resetToDefaults}
            sx={{ color: 'text.secondary' }}
          >
            Reset to Defaults
          </Button>
        </Box>
      </CardContent>

      {/* Add Contract Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Custom NFT Contract</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              autoFocus
              fullWidth
              label="Contract Address"
              placeholder="0x..."
              value={newContractForm.address}
              onChange={(e) => setNewContractForm(prev => ({ ...prev, address: e.target.value }))}
              sx={{ mb: 2 }}
              required
            />
            <TextField
              fullWidth
              label="Collection Name"
              placeholder="e.g., My NFT Collection"
              value={newContractForm.name}
              onChange={(e) => setNewContractForm(prev => ({ ...prev, name: e.target.value }))}
              sx={{ mb: 2 }}
              required
            />
            <TextField
              fullWidth
              label="Symbol"
              placeholder="e.g., MNC"
              value={newContractForm.symbol}
              onChange={(e) => setNewContractForm(prev => ({ ...prev, symbol: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Description (Optional)"
              placeholder="Brief description of the collection"
              value={newContractForm.description}
              onChange={(e) => setNewContractForm(prev => ({ ...prev, description: e.target.value }))}
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleAddContract}
            variant="contained"
            disabled={!newContractForm.address.trim() || !newContractForm.name.trim()}
          >
            Add Contract
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default ContractManager;