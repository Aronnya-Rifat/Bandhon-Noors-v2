import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  NavigationBar,
} from "expo-navigation-bar";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";

import {
  SafeAreaProvider,
} from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { AuthProvider } from "@/providers/AuthProvider";

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30_000,
          },
        },
      }),
  );

 

  return (
    <SafeAreaProvider>
      <QueryClientProvider
        client={queryClient}
      >
        <AuthProvider>
                    <NavigationBar style="dark" />

          <StatusBar style="dark" />

          <Stack
            screenOptions={{
              headerShown: false,
              animation: "fade",
              contentStyle: {
                backgroundColor:
                  colors.background,
              },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
