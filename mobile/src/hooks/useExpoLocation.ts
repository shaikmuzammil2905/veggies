import { useCallback, useEffect, useState } from "react";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LOCATION_STORAGE_KEY = "veggies_delivery_address";

export function useExpoLocation() {
  const [addressText, setAddressText] = useState<string>("Detecting location...");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detecting, setDetecting] = useState<boolean>(false);

  const refreshLocation = useCallback(async () => {
    setDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setAddressText("Hyderabad • Next-Day Morning Delivery");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });

      const reverse = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (reverse.length > 0) {
        const place = reverse[0];
        const fullAddr = [
          place.name,
          place.street,
          place.subregion || place.district,
          place.city,
          place.postalCode,
        ]
          .filter(Boolean)
          .join(", ");
        if (fullAddr) {
          setAddressText(fullAddr);
          await AsyncStorage.setItem(LOCATION_STORAGE_KEY, fullAddr);
        }
      }
    } catch {
      setAddressText((prev) =>
        prev === "Detecting location..." ? "Hyderabad • Tap to detect location" : prev
      );
    } finally {
      setDetecting(false);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(LOCATION_STORAGE_KEY)
      .then((saved) => {
        if (saved) setAddressText(saved);
        refreshLocation();
      })
      .catch(() => refreshLocation());
  }, [refreshLocation]);

  return { addressText, coords, detecting, refreshLocation };
}
