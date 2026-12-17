import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ExpoSplashScreen from "expo-splash-screen";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { RiderProvider, useRider } from "./src/context/RiderContext";
import { LoginScreen } from "./src/screens/LoginScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { OrderDetailScreen } from "./src/screens/OrderDetailScreen";
import { EarningsScreen } from "./src/screens/EarningsScreen";
import { NotificationsScreen } from "./src/screens/NotificationsScreen";
import { COLORS } from "./src/theme";

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function RiderTabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#115A1C",
        tabBarInactiveTintColor: "#E8F5E0",
        tabBarActiveBackgroundColor: "#E8F5E0",
        tabBarItemStyle: {
          borderRadius: 14,
          marginHorizontal: 4,
          marginVertical: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "800",
        },
        tabBarStyle: {
          backgroundColor: "#115A1C",
          borderTopWidth: 0,
          height: 60 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 4,
          paddingHorizontal: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = "home";
          if (route.name === "DashboardTab") icon = focused ? "home" : "home-outline";
          else if (route.name === "OrdersTab") icon = focused ? "cube" : "cube-outline";
          else if (route.name === "MapTab") icon = focused ? "location" : "location-outline";
          else if (route.name === "HistoryTab") icon = focused ? "time" : "time-outline";
          else if (route.name === "ProfileTab") icon = focused ? "person" : "person-outline";
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{ title: "Home" }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{ title: "Orders" }}
      />
      <Tab.Screen
        name="MapTab"
        component={MapScreen}
        options={{ title: "Map" }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={HistoryScreen}
        options={{ title: "History" }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}

function RiderNavigator() {
  const { user, loading } = useRider();

  useEffect(() => {
    if (!loading) {
      ExpoSplashScreen.hideAsync().catch(() => {});
    }
  }, [loading]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.softBg }}>
        <ActivityIndicator size="large" color={COLORS.primaryGreen} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: COLORS.softBg },
        animation: "slide_from_right",
        headerStyle: { backgroundColor: COLORS.white },
        headerTintColor: COLORS.darkGreen,
        headerTitleStyle: { fontWeight: "800" },
      }}
    >
      {!user ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="MainTabs"
            component={RiderTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="OrderDetail"
            component={OrderDetailScreen}
            options={{ title: "Delivery Details" }}
          />
          <Stack.Screen
            name="Earnings"
            component={EarningsScreen}
            options={{ title: "Earnings & Payouts" }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ title: "Notifications" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RiderProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <RiderNavigator />
        </NavigationContainer>
      </RiderProvider>
    </SafeAreaProvider>
  );
}
