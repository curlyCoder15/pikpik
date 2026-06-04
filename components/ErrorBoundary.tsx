import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { typography, spacing, radius, colors } from '../constants/tokens';

// Top-level React error boundary. When a JS error bubbles up, instead of the
// app white-screening (production) or showing a red-box (dev), we render a
// debug screen with the error message + stack + component stack the user can
// screenshot. Way more useful than "the app crashed" with no info.
//
// Caveat: this only catches errors that propagate through React render. Async
// errors inside event handlers / useEffects without try/catch fall through
// to the runtime and won't be caught here — those still need Xcode device
// logs or App Store Connect crash reports.

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    console.log('[ErrorBoundary] caught:', error.message);
    console.log('[ErrorBoundary] stack:', error.stack);
    console.log('[ErrorBoundary] component stack:', errorInfo.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const t = colors.light;
    const errMsg = this.state.error?.message ?? 'Unknown error';
    const stack = this.state.error?.stack ?? 'No stack available';
    const componentStack = this.state.errorInfo?.componentStack ?? 'No component stack available';

    return (
      <View style={[styles.container, { backgroundColor: t.bg }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, { color: t.error }]}>Something broke.</Text>
          <Text style={[styles.subtitle, { color: t.textSub }]}>
            Screenshot this whole screen and send it. Tap "Try again" to keep going.
          </Text>

          <View style={[styles.codeBlock, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.codeLabel, { color: t.textMuted }]}>ERROR</Text>
            <Text style={[styles.codeText, { color: t.text }]} selectable>
              {errMsg}
            </Text>

            <Text style={[styles.codeLabel, { color: t.textMuted, marginTop: spacing.md }]}>STACK</Text>
            <Text style={[styles.codeText, { color: t.text }]} selectable>
              {stack}
            </Text>

            <Text style={[styles.codeLabel, { color: t.textMuted, marginTop: spacing.md }]}>COMPONENT</Text>
            <Text style={[styles.codeText, { color: t.text }]} selectable>
              {componentStack}
            </Text>
          </View>

          <TouchableOpacity
            onPress={this.handleReset}
            style={[styles.button, { backgroundColor: t.terracotta }]}
          >
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }
}

const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingTop: 80, paddingBottom: 60 },
  title: { ...typography.titleLg, marginBottom: spacing.xs },
  subtitle: { ...typography.body, marginBottom: spacing.lg },
  codeBlock: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  codeLabel: {
    ...typography.caption,
    fontWeight: '700',
    letterSpacing: 1,
  },
  codeText: {
    fontFamily: monoFont,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  button: {
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    ...typography.titleMd,
    fontWeight: '700',
  },
});
