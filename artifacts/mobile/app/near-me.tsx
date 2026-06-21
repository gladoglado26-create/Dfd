import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MapView, Marker } from "@/lib/maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/ProductCard";
import { useColors } from "@/hooks/useColors";
import { Product, supabase } from "@/lib/supabase";

const { width, height } = Dimensions.get("window");

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

type ProductWithDist = Product & { distance?: number };

export default function NearMeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [products, setProducts] = useState<ProductWithDist[]>([]);
  const [loading, setLoading] = useState(true);
  const [permissionError, setPermissionError] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");

  useEffect(() => {
    const init = async () => {
      if (Platform.OS === "web") {
        // Web geolocation
        navigator.geolocation?.getCurrentPosition(
          (pos) => {
            setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
            fetchNearby(pos.coords.latitude, pos.coords.longitude);
          },
          () => { setPermissionError(true); setLoading(false); }
        );
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") { setPermissionError(true); setLoading(false); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      fetchNearby(pos.coords.latitude, pos.coords.longitude);
    };
    init();
  }, []);

  const fetchNearby = async (lat: number, lon: number) => {
    const { data } = await supabase
      .from("products")
      .select("*, seller:profiles(*)")
      .eq("status", "active")
      .not("latitude", "is", null)
      .not("longitude", "is", null)
      .limit(50);

    if (data) {
      const withDist = (data as Product[])
        .map((p) => ({
          ...p,
          distance: p.latitude && p.longitude ? distanceKm(lat, lon, p.latitude, p.longitude) : undefined,
        }))
        .filter((p) => p.distance !== undefined && p.distance < 100)
        .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
      setProducts(withDist);
    }
    setLoading(false);
  };

  const CARD_WIDTH = (width - 48) / 2;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Near Me</Text>
          {location && <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{products.length} listings within 100km</Text>}
        </View>
        <View style={styles.viewToggle}>
          {(["list", "map"] as const).map((v) => (
            <Pressable
              key={v}
              style={[styles.toggleBtn, { backgroundColor: view === v ? colors.primary : colors.muted }]}
              onPress={() => setView(v)}
            >
              <Ionicons name={v === "list" ? "list-outline" : "map-outline"} size={18} color={view === v ? "#fff" : colors.mutedForeground} />
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Finding listings near you...</Text>
        </View>
      ) : permissionError ? (
        <View style={styles.centered}>
          <Ionicons name="location-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Location Access Required</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Enable location access to see listings near you</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="map-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No listings nearby</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No listings found within 100km of your location</Text>
        </View>
      ) : view === "map" && Platform.OS !== "web" ? (
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: location?.latitude ?? 0,
            longitude: location?.longitude ?? 0,
            latitudeDelta: 0.5,
            longitudeDelta: 0.5,
          }}
          showsUserLocation
        >
          {products.map((p) =>
            p.latitude && p.longitude ? (
              <Marker
                key={p.id}
                coordinate={{ latitude: p.latitude, longitude: p.longitude }}
                title={p.title}
                description={`${p.price} ${p.currency}`}
                onCalloutPress={() => router.push({ pathname: "/product/[id]", params: { id: p.id } })}
              />
            ) : null
          )}
        </MapView>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 100 }]}
          columnWrapperStyle={{ gap: 14, marginBottom: 14 }}
          renderItem={({ item }) => (
            <View style={{ width: CARD_WIDTH }}>
              <Pressable onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}>
                {item.distance !== undefined && (
                  <View style={[styles.distBadge, { backgroundColor: colors.primary }]}>
                    <Ionicons name="location-outline" size={10} color="#fff" />
                    <Text style={styles.distText}>{item.distance.toFixed(1)}km</Text>
                  </View>
                )}
              </Pressable>
              <ProductCard product={item} />
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  viewToggle: { flexDirection: "row", gap: 6 },
  toggleBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  loadingText: { fontFamily: "Inter_400Regular", fontSize: 14, marginTop: 8 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  grid: { padding: 16, paddingTop: 20 },
  distBadge: { position: "absolute", top: 8, left: 8, zIndex: 1, flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  distText: { color: "#fff", fontFamily: "Inter_500Medium", fontSize: 10 },
});
