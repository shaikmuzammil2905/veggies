import React, { useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import * as ExpoSplashScreen from "expo-splash-screen";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer, NavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { AppProvider, useApp } from "./src/context/AppContext";
import { InAppNotificationBanner, BannerPayload } from "./src/components/InAppNotificationBanner";
import { ScreenBackground } from "./src/components/ScreenBackground";
import { SplashScreen } from "./src/screens/SplashScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { CategoriesScreen } from "./src/screens/CategoriesScreen";
import { CategoryProductsScreen } from "./src/screens/CategoryProductsScreen";
import { ProductDetailScreen } from "./src/screens/ProductDetailScreen";
import { SearchScreen } from "./src/screens/SearchScreen";
import { CartScreen } from "./src/screens/CartScreen";
import { CheckoutScreen } from "./src/screens/CheckoutScreen";
import { OrderSuccessScreen } from "./src/screens/OrderSuccessScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { OrderTrackScreen } from "./src/screens/OrderTrackScreen";
import { NotificationsScreen } from "./src/screens/NotificationsScreen";
import { AddressesScreen } from "./src/screens/AddressesScreen";
import { AccountScreen } from "./src/screens/AccountScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { InfoScreen } from "./src/screens/InfoScreen";
import { COLORS } from "./src/theme";

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { cartSummary } = useApp();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        sceneStyle: { backgroundColor: "transparent" },
        headerStyle: { backgroundColor: COLORS.white },
        headerTitleStyle: { fontWeight: "800", color: COLORS.darkGreen },
        headerShadowVisible: true,
        tabBarActiveTintColor: COLORS.primaryGreen,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          height: 54 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = "home";
          if (route.name === "HomeTab") iconName = focused ? "home" : "home-outline";
          else if (route.name === "CategoriesTab")
            iconName = focused ? "grid" : "grid-outline";
          else if (route.name === "CartTab")
            iconName = focused ? "basket" : "basket-outline";
          else if (route.name === "OrdersTab")
            iconName = focused ? "receipt" : "receipt-outline";
          else if (route.name === "AccountTab")
            iconName = focused ? "person" : "person-outline";
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ title: "Home", headerShown: false }}
      />
      <Tab.Screen
        name="CategoriesTab"
        component={CategoriesScreen}
        options={{ title: "Categories" }}
      />
      <Tab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: "Basket",
          tabBarBadge: cartSummary.itemCount > 0 ? cartSummary.itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.brandOrange, color: COLORS.white },
        }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{ title: "Orders" }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{ title: "Account" }}
      />
    </Tab.Navigator>
  );
}

function RootNavigator({
  navRef,
}: {
  navRef: React.RefObject<NavigationContainerRef<any> | null>;
}) {
  const { banner, dismissBanner } = useApp();

  const handleBannerPress = (payload: BannerPayload) => {
    dismissBanner();
    if (!navRef.current) return;
    if (payload.link === "/cart") {
      navRef.current.navigate("MainTabs", { screen: "CartTab" });
    } else if (payload.link === "/login") {
      navRef.current.navigate("Login");
    } else if (payload.link?.startsWith("/track/")) {
      navRef.current.navigate("OrderTrack", {
        id: payload.link.replace("/track/", ""),
      });
    } else {
      navRef.current.navigate("Notifications");
    }
  };

  return (
    <>
      <Stack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: "transparent" },
          headerStyle: { backgroundColor: COLORS.white },
          headerTintColor: COLORS.darkGreen,
          headerTitleStyle: { fontWeight: "800" },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{ title: "All Categories" }}
        />
        <Stack.Screen
          name="CategoryProducts"
          component={CategoryProductsScreen}
          options={({ route }: any) => ({ title: route.params?.name || "Produce" })}
        />
        <Stack.Screen
          name="ProductDetail"
          component={ProductDetailScreen}
          options={{ title: "Product Details" }}
        />
        <Stack.Screen
          name="Search"
          component={SearchScreen}
          options={{ title: "Search Vegetables" }}
        />
        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
          options={{ title: "Checkout" }}
        />
        <Stack.Screen
          name="OrderSuccess"
          component={OrderSuccessScreen}
          options={{ title: "Order Confirmed", headerShown: false }}
        />
        <Stack.Screen
          name="OrderTrack"
          component={OrderTrackScreen}
          options={{ title: "Track Order" }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: "Notifications" }}
        />
        <Stack.Screen
          name="Addresses"
          component={AddressesScreen}
          options={{ title: "Delivery Addresses" }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: "Sign In" }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ title: "Create Account" }}
        />
        <Stack.Screen
          name="Info"
          component={InfoScreen}
          options={{ title: "THE VEGGIES Info" }}
        />
      </Stack.Navigator>

      <InAppNotificationBanner
        banner={banner}
        onPress={handleBannerPress}
        onDismiss={dismissBanner}
      />
    </>
  );
}

export default function App() {
  const navRef = useRef<NavigationContainerRef<any> | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("veggies_onboarded")
      .then((val) => {
        if (val !== "1") setShowOnboarding(true);
      })
      .catch(() => {});
  }, []);

  const handleNotificationNavigate = (link?: string | null) => {
    if (!navRef.current) return;
    if (link?.startsWith("/track/")) {
      navRef.current.navigate("OrderTrack", { id: link.replace("/track/", "") });
    } else {
      navRef.current.navigate("Notifications");
    }
  };

  return (
    <SafeAreaProvider>
      <ScreenBackground>
        <AppProvider onNotificationNavigate={handleNotificationNavigate}>
          <NavigationContainer ref={navRef}>
            <StatusBar style="dark" />
            {showOnboarding && !showSplash ? (
              <OnboardingScreen onDone={() => setShowOnboarding(false)} />
            ) : (
              <RootNavigator navRef={navRef} />
            )}
            {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
          </NavigationContainer>
        </AppProvider>
      </ScreenBackground>
    </SafeAreaProvider>
  );
}
