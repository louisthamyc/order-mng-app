import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { ActivityIndicator, View } from "react-native";
import palette from "../utils/colors";
import { queryClient } from "../services/api/query-client";
import { setAccessTokenProvider } from "../services/api/client";
import { getAccessToken } from "../utils/token-store";
import { AuthProvider, useAuth } from "../utils/auth-context";
import { isAdminRole } from "../utils/role";

setAccessTokenProvider(getAccessToken);

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { isSignedIn, isAuthReady, role } = useAuth();

  if (!isAuthReady) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={palette.green} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.canvas },
      }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Protected guard={isAdminRole(role)}>
          <Stack.Screen name="create-order" />
        </Stack.Protected>
        <Stack.Screen name="order/[orderId]" />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
