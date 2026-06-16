import { ErrorScreen } from "@/components/shell/state-screens";

export default function ServerError() {
  return (
    <ErrorScreen
      title="Server error"
      message="Something went wrong on our end. Please try again."
      onRetry={() => window.location.reload()}
    />
  );
}
