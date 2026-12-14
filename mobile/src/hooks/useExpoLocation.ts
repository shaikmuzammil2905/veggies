import { useCallback, useEffect, useState } from "react";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LOCATION_STORAGE_KEY = "veggies_delivery_address";

export interface DetectedAddressParts {
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export function useExpoLocation() {
  const [addressText, setAddressText] = useState<string>("Detecting location...");
  const [addressParts, setAddressParts] = useState<DetectedAddressParts | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detecting, setDetecting] = useState<boolean>(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);

  const refreshLocation = useCallback(async (): Promise<DetectedAddressParts | null> => {
    setDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setPermissionDenied(true);
        setAddressText("Location permission needed • Tap to enable");
        return null;
      }
      setPermissionDenied(false);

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
        const parts: DetectedAddressParts = {
          street: [place.name, place.street].filter(Boolean).join(" ") || "",
          area: place.subregion || place.district || place.city || "",
          city: place.city || "Hyderabad",
          state: place.region || "Telangana",
          pincode: place.postalCode || "",
        };
        setAddressParts(parts);

        const fullAddr = [parts.street, parts.area, parts.city, parts.pincode]
          .filter(Boolean)
          .join(", ");
        if (fullAddr) {
          setAddressText(fullAddr);
          await AsyncStorage.setItem(LOCATION_STORAGE_KEY, fullAddr);
        }
        return parts;
      }
      return null;
    } catch {
      setAddressText((prev) =>
        prev === "Detecting location..." ? "Tap to detect delivery location" : prev
      );
      return null;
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

  return { addressText, addressParts, coords, detecting, permissionDenied, refreshLocation };
}
