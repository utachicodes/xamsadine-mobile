import { ChatView } from "./(app)/chat";

// Public guest chat (#4 parity with web #79): capped anonymous Council
// access without an account. The soft wall inside ChatView routes to signup.
export default function GuestChatScreen() {
  return <ChatView guest />;
}
