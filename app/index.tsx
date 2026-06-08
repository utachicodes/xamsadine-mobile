import { Redirect } from "expo-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import { ActivityIndicator, View } from "react-native";
import { Colors } from "@/constants/colors";

export default function Root() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return <Redirect href={isAuthenticated ? "/(app)" : "/(auth)/login"} />;
}
