"use client";

// Contains a crash in one panel (plan 6, Q3): the rest of the app and the board keep
// working, and the panel offers "Reload this panel". Nothing is sent anywhere.

import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import styles from "./ErrorBoundary.module.css";

type Props = { area: string; children: ReactNode; onReset?: () => void; inline?: boolean; floating?: boolean };

export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[draw] The ${this.props.area} stopped working.`, error, info.componentStack);
  }

  reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={styles.box} data-inline={this.props.inline || undefined} data-floating={this.props.floating || undefined} role="alert">
        <strong>This {this.props.area} stopped working.</strong>
        <span>Your board is safe and still saving.</span>
        <button type="button" className={styles.button} onClick={this.reset}>Reload this {this.props.area}</button>
      </div>
    );
  }
}
