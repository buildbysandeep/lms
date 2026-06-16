import { Component, type ReactNode } from "react";
import { ErrorScreen } from "./state-screens";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * App-level error boundary. Catches render/runtime errors anywhere in the admin
 * tree and shows a recoverable "something went wrong" screen instead of a blank
 * page. `reset` clears the error so the user can retry.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Admin error boundary:", error);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      return <ErrorScreen onRetry={this.reset} />;
    }
    return this.props.children;
  }
}
