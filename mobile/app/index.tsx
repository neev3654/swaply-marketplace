import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants';
import { apiClient } from '@/services';
import type { HealthCheckResponse } from '@/types';

type ConnectionStatus = 'idle' | 'loading' | 'success' | 'error';

export default function HomeScreen() {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [healthData, setHealthData] = useState<HealthCheckResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const testConnection = useCallback(async () => {
    setStatus('loading');
    setHealthData(null);
    setErrorMessage('');

    try {
      const response = await apiClient.get<HealthCheckResponse>('/health');
      setHealthData(response.data);
      setStatus('success');
    } catch (error: unknown) {
      let message = 'Unable to connect to the server.';

      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        message = axiosError.response?.data?.message || message;
      } else if (error && typeof error === 'object' && 'message' in error) {
        const err = error as { message: string };
        if (err.message.includes('Network Error')) {
          message =
            'Network error. Make sure your phone and laptop are on the same Wi-Fi network and the server is running.';
        } else if (err.message.includes('timeout')) {
          message = 'Request timed out. Check if the backend server is running.';
        } else {
          message = err.message;
        }
      }

      setErrorMessage(message);
      setStatus('error');
    }
  }, []);

  const getStatusIcon = (): { name: keyof typeof Ionicons.glyphMap; color: string } => {
    switch (status) {
      case 'success':
        return { name: 'checkmark-circle', color: Colors.success };
      case 'error':
        return { name: 'close-circle', color: Colors.error };
      case 'loading':
        return { name: 'sync', color: Colors.primary };
      default:
        return { name: 'cloud-outline', color: Colors.textTertiary };
    }
  };

  const icon = getStatusIcon();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.appName}>Swaply</Text>
          <Text style={styles.tagline}>Student Marketplace</Text>
        </View>

        {/* Connection Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Backend Connection Test</Text>
          <Text style={styles.cardDescription}>
            Verify that the mobile app can communicate with the Express API server.
          </Text>

          {/* API URL Display */}
          <View style={styles.urlContainer}>
            <Ionicons name="link" size={16} color={Colors.textTertiary} />
            <Text style={styles.urlText} numberOfLines={1}>
              {apiUrl}/api/v1/health
            </Text>
          </View>

          {/* Status Icon */}
          <View style={styles.statusContainer}>
            {status === 'loading' ? (
              <ActivityIndicator size="large" color={Colors.primary} />
            ) : (
              <Ionicons name={icon.name} size={64} color={icon.color} />
            )}
          </View>

          {/* Status Message */}
          {status === 'idle' && (
            <Text style={styles.idleText}>
              Tap the button below to test the connection.
            </Text>
          )}

          {status === 'success' && healthData && (
            <View style={styles.successContainer}>
              <Text style={styles.successText}>Connected Successfully!</Text>
              <View style={styles.detailsContainer}>
                <DetailRow label="Message" value={healthData.message} />
                <DetailRow label="Environment" value={healthData.environment} />
                <DetailRow
                  label="Server Uptime"
                  value={`${Math.floor(healthData.uptime)}s`}
                />
                <DetailRow
                  label="Timestamp"
                  value={new Date(healthData.timestamp).toLocaleTimeString()}
                />
              </View>
            </View>
          )}

          {status === 'error' && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorTitle}>Connection Failed</Text>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Test Button */}
          <TouchableOpacity
            style={[styles.button, status === 'loading' && styles.buttonDisabled]}
            onPress={testConnection}
            disabled={status === 'loading'}
            activeOpacity={0.7}
          >
            <Ionicons
              name={status === 'loading' ? 'hourglass' : 'flash'}
              size={20}
              color={Colors.textInverse}
            />
            <Text style={styles.buttonText}>
              {status === 'loading' ? 'Testing...' : 'Test Connection'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Instructions Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Setup Instructions</Text>
          <View style={styles.instructionsList}>
            <InstructionItem
              number="1"
              text="Start the backend: cd server && npm run dev"
            />
            <InstructionItem
              number="2"
              text="Set EXPO_PUBLIC_API_URL in mobile/.env to your laptop's local IP (e.g., http://192.168.1.100:5000)"
            />
            <InstructionItem
              number="3"
              text="Ensure your phone and laptop are on the same Wi-Fi network"
            />
            <InstructionItem number="4" text="Tap 'Test Connection' above" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Sub-components
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function InstructionItem({ number, text }: { number: string; text: string }) {
  return (
    <View style={styles.instructionItem}>
      <View style={styles.instructionNumber}>
        <Text style={styles.instructionNumberText}>{number}</Text>
      </View>
      <Text style={styles.instructionText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.section,
  },
  header: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
  },
  appName: {
    fontSize: Typography.sizes.display,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  cardTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  cardDescription: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
    lineHeight: Typography.sizes.md * Typography.lineHeights.relaxed,
    marginBottom: Spacing.lg,
  },
  urlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  urlText: {
    fontSize: Typography.sizes.sm,
    color: Colors.textTertiary,
    fontFamily: 'monospace',
    flex: 1,
  },
  statusContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 80,
    marginBottom: Spacing.lg,
  },
  idleText: {
    fontSize: Typography.sizes.md,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  successContainer: {
    marginBottom: Spacing.xl,
  },
  successText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.success,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  detailsContainer: {
    backgroundColor: Colors.successLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  detailValue: {
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    fontWeight: Typography.weights.semibold,
    maxWidth: '60%',
    textAlign: 'right',
  },
  errorContainer: {
    backgroundColor: Colors.errorLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  errorTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.error,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: Typography.sizes.md,
    color: Colors.textPrimary,
    lineHeight: Typography.sizes.md * Typography.lineHeights.relaxed,
  },
  button: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md + 2,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.textInverse,
  },
  instructionsList: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  instructionNumber: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  instructionNumberText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  instructionText: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
    lineHeight: Typography.sizes.md * Typography.lineHeights.relaxed,
    flex: 1,
  },
});
