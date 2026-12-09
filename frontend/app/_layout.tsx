import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "../stores/auth-store";

const queryClient = new QueryClient();

export default function RootLayout() {
  const initializeSession = useAuthStore((state) => state.initializeSession);

  useEffect(() => {
    void initializeSession();
  }, [initializeSession]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="occasion-create" />
          <Stack.Screen name="occasion-manage" />
          <Stack.Screen name="occasion-detail" />
          <Stack.Screen name="invite/[inviteCode]" />
          <Stack.Screen name="dreams" />
          <Stack.Screen name="dream/[shareCode]" />
          <Stack.Screen name="gifts/received" />
          <Stack.Screen name="gifts/given" />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
