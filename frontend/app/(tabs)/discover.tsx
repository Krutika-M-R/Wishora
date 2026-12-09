import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { colors, radii, shadows, sizing, spacing, typography } from "../../theme/tokens";

type Store = "AMAZON" | "MYNTRA" | "FLIPKART" | "MEESHO";
type StoreSearch = {
  store: Store;
  displayName: string;
  searchUrl: string;
  catalogAvailable: boolean;
  message: string;
};
type GiftSearch = {
  query: string;
  category: string;
  categories: string[];
  popularSearches: string[];
  catalogAvailable: boolean;
  catalogMessage: string;
  stores: StoreSearch[];
};
type FavoriteGift = {
  id: string;
  title: string;
  store: Store;
  productUrl: string;
  estimatedPrice: number | null;
};

const storeOrder: Store[] = ["AMAZON", "MYNTRA", "FLIPKART", "MEESHO"];
const storeColors: Record<Store, string> = {
  AMAZON: "#FF9900",
  MYNTRA: "#E83E8C",
  FLIPKART: "#2874F0",
  MEESHO: "#9F2089"
};
const storeShortNames: Record<Store, string> = {
  AMAZON: "a",
  MYNTRA: "M",
  FLIPKART: "f",
  MEESHO: "m"
};

export default function Discover() {
  const { width } = useWindowDimensions();
  const compact = width < 620;
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<GiftSearch | null>(null);
  const [favorites, setFavorites] = useState<FavoriteGift[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedStores, setSelectedStores] = useState<Store[]>(storeOrder);
  const [loading, setLoading] = useState(false);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [favoriteTitle, setFavoriteTitle] = useState("");
  const [favoriteUrl, setFavoriteUrl] = useState("");
  const [favoriteStore, setFavoriteStore] = useState<Store>("AMAZON");
  const [favoritePrice, setFavoritePrice] = useState("");

  const loadFavorites = useCallback(async () => {
    setFavoritesLoading(true);
    try {
      const response = await apiClient<FavoriteGift[]>("/gifts/favorites");
      setFavorites(response.data ?? []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load saved gifts.");
    } finally {
      setFavoritesLoading(false);
    }
  }, []);

  const runSearch = useCallback(async (searchTerm = query, category = selectedCategory) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("q", searchTerm.trim());
      if (category) params.set("category", category);
      const response = await apiClient<GiftSearch>(`/gifts/search?${params.toString()}`);
      setSearch(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gift search is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory]);

  useEffect(() => {
    void runSearch("", "");
    void loadFavorites();
  }, []);

  async function openStore(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open store", "Please try opening the store search again.");
    }
  }

  function chooseCategory(category: string) {
    const nextCategory = selectedCategory === category ? "" : category;
    setSelectedCategory(nextCategory);
    void runSearch(query, nextCategory);
  }

  function choosePopularSearch(searchTerm: string) {
    setQuery(searchTerm);
    void runSearch(searchTerm, selectedCategory);
  }

  function toggleStore(store: Store) {
    setSelectedStores((current) => current.includes(store)
      ? current.filter((value) => value !== store)
      : [...current, store]);
  }

  async function saveFavorite() {
    const price = favoritePrice.trim();
    if (!favoriteTitle.trim() || !favoriteUrl.trim()) {
      setError("Enter a gift name and its product URL.");
      return;
    }
    if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setError("Enter a valid estimated price.");
      return;
    }
    try {
      setError("");
      await apiClient<FavoriteGift>("/gifts/favorites", {
        method: "POST",
        body: JSON.stringify({
          title: favoriteTitle.trim(),
          store: favoriteStore,
          productUrl: favoriteUrl.trim(),
          estimatedPrice: price ? Number(price) : null
        })
      });
      setFavoriteTitle("");
      setFavoriteUrl("");
      setFavoritePrice("");
      setShowSaveForm(false);
      await loadFavorites();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this gift.");
    }
  }

  async function deleteFavorite(giftId: string) {
    try {
      await apiClient<void>(`/gifts/favorites/${giftId}`, { method: "DELETE" });
      setFavorites((current) => current.filter((gift) => gift.id !== giftId));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove this saved gift.");
    }
  }

  const visibleStores = (search?.stores ?? []).filter((store) => selectedStores.includes(store.store));

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <BrandMark compact />
          <View style={styles.headerBadge}><Text style={styles.headerBadgeText}>GIFT DISCOVERY</Text></View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>A LITTLE INSPIRATION</Text>
            <Text style={styles.title}>Find their kind of lovely.</Text>
            <Text style={styles.subtitle}>Search trusted stores and save gift links you love.</Text>
          </View>
          <View style={styles.heroIcon}><Text style={styles.heroIconText}>✦</Text></View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void runSearch()}
            placeholder="Search any gift..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={styles.searchInput}
            accessibilityLabel="Search gifts"
          />
          {query ? <Pressable onPress={() => { setQuery(""); void runSearch("", selectedCategory); }}><Text style={styles.clearSearch}>×</Text></Pressable> : null}
          <Pressable accessibilityRole="button" onPress={() => void runSearch()} style={styles.searchButton}>
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
        </View>

        {!!error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => setError("")}><Text style={styles.dismissText}>Dismiss</Text></Pressable>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingState}><ActivityIndicator color={colors.purple} /><Text style={styles.loadingText}>Finding stores…</Text></View>
        ) : null}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Browse categories</Text>
        </View>
        <View style={styles.categoryGrid}>
          {(search?.categories ?? []).map((category, index) => (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedCategory === category }}
              onPress={() => chooseCategory(category)}
              style={[styles.categoryChip, selectedCategory === category && styles.categoryChipSelected]}
            >
              <Text style={styles.categoryEmoji}>{categoryIcons[index % categoryIcons.length]}</Text>
              <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextSelected]}>{category}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>Popular searches</Text><Text style={styles.sectionHint}>Tap to search these ideas</Text></View>
        </View>
        <View style={styles.suggestionList}>
          {(search?.popularSearches ?? []).map((suggestion) => (
            <Pressable key={suggestion} onPress={() => choosePopularSearch(suggestion)} style={styles.suggestionChip}>
              <Text style={styles.suggestionIcon}>↗</Text>
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>{query || selectedCategory ? "Search stores" : "Trending searches"}</Text><Text style={styles.sectionHint}>Open the retailer’s own search results</Text></View>
        </View>
        <View style={styles.filterCard}>
          <Text style={styles.filterLabel}>STORES</Text>
          <View style={styles.storeFilters}>
            {storeOrder.map((store) => (
              <Pressable key={store} onPress={() => toggleStore(store)} style={[styles.storeFilter, selectedStores.includes(store) && styles.storeFilterSelected]}>
                <View style={[styles.storeDot, { backgroundColor: storeColors[store] }]} />
                <Text style={[styles.storeFilterText, selectedStores.includes(store) && styles.storeFilterTextSelected]}>{storeName(store)}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.priceNote}>
            <Text style={styles.priceNoteIcon}>ⓘ</Text>
            <Text style={styles.priceNoteText}>Set price filters on the retailer’s results page. Wishora doesn’t have authorized live product feeds yet.</Text>
          </View>
        </View>

        {!loading && search?.catalogAvailable === false ? (
          <View style={styles.infoCard}>
            <View style={styles.infoIcon}><Text style={styles.infoIconText}>♡</Text></View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoTitle}>Shop real listings</Text>
              <Text style={styles.infoDescription}>{search.catalogMessage}</Text>
            </View>
          </View>
        ) : null}

        {!loading && visibleStores.length > 0 ? visibleStores.map((store) => (
          <View key={store.store} style={styles.storeCard}>
            <View style={[styles.storeLogo, { backgroundColor: storeColors[store.store] }]}>
              <Text style={styles.storeLogoText}>{storeShortNames[store.store]}</Text>
            </View>
            <View style={styles.storeCopy}>
              <Text style={styles.storeName}>{store.displayName}</Text>
              <Text style={styles.storeMessage}>{store.message}</Text>
              <Text style={styles.liveLabel}>RETAILER SEARCH · OPENS EXTERNAL STORE</Text>
            </View>
            <Pressable accessibilityRole="link" onPress={() => void openStore(store.searchUrl)} style={styles.viewStoreButton}>
              <Text style={styles.viewStoreText}>View</Text>
            </Pressable>
          </View>
        )) : null}

        {!loading && visibleStores.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>No stores selected</Text>
            <Text style={styles.emptyText}>Select at least one retailer above to continue.</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>Saved gifts</Text><Text style={styles.sectionHint}>Your personal collection of product links</Text></View>
          <Pressable onPress={() => setShowSaveForm((shown) => !shown)} style={styles.saveGiftButton}>
            <Text style={styles.saveGiftButtonText}>{showSaveForm ? "Cancel" : "＋ Save a link"}</Text>
          </Pressable>
        </View>

        {showSaveForm ? (
          <View style={styles.saveForm}>
            <Text style={styles.formTitle}>Save a product link</Text>
            <TextInput value={favoriteTitle} onChangeText={setFavoriteTitle} placeholder="Gift name" placeholderTextColor={colors.textMuted} style={styles.formInput} />
            <TextInput value={favoriteUrl} onChangeText={setFavoriteUrl} placeholder="https://store/product..." placeholderTextColor={colors.textMuted} autoCapitalize="none" keyboardType="url" style={styles.formInput} />
            <View style={styles.storeFilters}>
              {storeOrder.map((store) => (
                <Pressable key={store} onPress={() => setFavoriteStore(store)} style={[styles.storeFilter, favoriteStore === store && styles.storeFilterSelected]}>
                  <Text style={[styles.storeFilterText, favoriteStore === store && styles.storeFilterTextSelected]}>{storeName(store)}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={favoritePrice} onChangeText={(value) => setFavoritePrice(value.replace(/[^\d.]/g, ""))} placeholder="Estimated price (optional)" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" style={styles.formInput} />
            <Pressable onPress={() => void saveFavorite()} style={styles.saveSubmit}><Text style={styles.saveSubmitText}>Save gift</Text></Pressable>
          </View>
        ) : null}

        {favoritesLoading ? <ActivityIndicator color={colors.purple} style={styles.favoriteLoader} /> : null}
        {!favoritesLoading && favorites.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>♡</Text>
            <Text style={styles.emptyTitle}>No saved gifts yet</Text>
            <Text style={styles.emptyText}>Save product links to keep thoughtful ideas together.</Text>
          </View>
        ) : favorites.map((gift) => (
          <View key={gift.id} style={styles.favoriteCard}>
            <View style={[styles.storeLogoSmall, { backgroundColor: storeColors[gift.store] }]}><Text style={styles.storeLogoText}>{storeShortNames[gift.store]}</Text></View>
            <View style={styles.favoriteCopy}>
              <Text style={styles.favoriteTitle} numberOfLines={1}>{gift.title}</Text>
              <Text style={styles.favoriteStore}>{storeName(gift.store)}{gift.estimatedPrice != null ? ` · ₹${Number(gift.estimatedPrice).toFixed(2)}` : ""}</Text>
            </View>
            <Pressable accessibilityRole="link" onPress={() => void openStore(gift.productUrl)} style={styles.favoriteOpen}><Text style={styles.favoriteOpenText}>View</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${gift.title} from saved gifts`} onPress={() => void deleteFavorite(gift.id)} style={styles.favoriteRemove}><Text style={styles.favoriteRemoveText}>×</Text></Pressable>
          </View>
        ))}

        <Text style={styles.disclosure}>Retailer searches open external websites. Wishora does not currently receive product prices, images or inventory from these stores.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function storeName(store: Store) {
  return { AMAZON: "Amazon", MYNTRA: "Myntra", FLIPKART: "Flipkart", MEESHO: "Meesho" }[store];
}

const categoryIcons = ["🎂", "◇", "▣", "✦", "⌂", "▤", "✿", "♡", "✧", "◉", "❀", "☼"];

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  header: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  headerBadge: { backgroundColor: colors.purpleTint, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  headerBadgeText: { color: colors.purpleDeep, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  hero: { flexDirection: "row", alignItems: "center", borderRadius: radii.xl, backgroundColor: colors.purple, padding: spacing.lg, overflow: "hidden", marginBottom: spacing.md, ...shadows.card },
  heroCopy: { flex: 1 },
  eyebrow: { color: colors.purpleOnColor, fontSize: 9, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.white, fontSize: 25, lineHeight: 30, fontWeight: "900", letterSpacing: -0.5, marginTop: spacing.xs },
  subtitle: { color: colors.purpleOnColor, fontSize: 12, lineHeight: 18, marginTop: spacing.xs },
  heroIcon: { width: 58, height: 58, borderRadius: radii.lg, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center", marginLeft: spacing.sm, transform: [{ rotate: "7deg" }] },
  heroIconText: { color: colors.purple, fontSize: 30, fontWeight: "900" },
  searchBox: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingLeft: spacing.md, paddingRight: spacing.xs, ...shadows.card },
  searchIcon: { color: colors.purple, fontSize: 24, fontWeight: "800" },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: spacing.sm },
  clearSearch: { color: colors.textMuted, fontSize: 22, paddingHorizontal: spacing.xs },
  searchButton: { backgroundColor: colors.purple, borderRadius: radii.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  searchButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  errorCard: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", backgroundColor: colors.errorBackground, borderRadius: radii.md, padding: spacing.md, marginTop: spacing.sm },
  errorText: { flex: 1, color: colors.error, fontSize: 12, fontWeight: "700" },
  dismissText: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  loadingState: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.sm, padding: spacing.md },
  loadingText: { color: colors.textMuted, fontSize: 12 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "900" },
  sectionHint: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  categoryChip: { flexDirection: "row", alignItems: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  categoryChipSelected: { backgroundColor: colors.purpleTint, borderColor: colors.purple },
  categoryEmoji: { fontSize: 14 },
  categoryText: { color: colors.text, fontSize: 11, fontWeight: "700" },
  categoryTextSelected: { color: colors.purpleDeep },
  suggestionList: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  suggestionChip: { flexDirection: "row", alignItems: "center", gap: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.yellowSoft, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  suggestionIcon: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  suggestionText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  filterCard: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm, ...shadows.card },
  filterLabel: { color: colors.textMuted, fontSize: 9, fontWeight: "900", letterSpacing: 1, marginBottom: spacing.xs },
  storeFilters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  storeFilter: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  storeFilterSelected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  storeDot: { width: 8, height: 8, borderRadius: radii.pill },
  storeFilterText: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
  storeFilterTextSelected: { color: colors.purpleDeep },
  priceNote: { flexDirection: "row", gap: spacing.xs, marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  priceNoteIcon: { color: colors.purple, fontSize: 13, fontWeight: "900" },
  priceNoteText: { flex: 1, color: colors.textMuted, fontSize: 10, lineHeight: 15 },
  infoCard: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.purpleTint, padding: spacing.md, marginBottom: spacing.sm },
  infoIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.white },
  infoIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  infoCopy: { flex: 1 },
  infoTitle: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  infoDescription: { color: colors.purpleDeep, fontSize: 10, lineHeight: 15, marginTop: 3 },
  storeCard: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginTop: spacing.xs, ...shadows.card },
  storeLogo: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.md },
  storeLogoText: { color: colors.white, fontSize: 19, fontWeight: "900" },
  storeCopy: { flex: 1 },
  storeName: { color: colors.text, fontSize: 13, fontWeight: "900" },
  storeMessage: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  liveLabel: { color: colors.purple, fontSize: 8, fontWeight: "900", letterSpacing: 0.5, marginTop: 5 },
  viewStoreButton: { borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  viewStoreText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  emptyState: { alignItems: "center", borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg, marginTop: spacing.sm },
  emptyIcon: { color: colors.purple, fontSize: 30, fontWeight: "900" },
  emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "900", marginTop: spacing.xs },
  emptyText: { color: colors.textMuted, fontSize: 11, textAlign: "center", marginTop: spacing.xs },
  saveGiftButton: { borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  saveGiftButtonText: { color: colors.white, fontSize: 10, fontWeight: "900" },
  saveForm: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm, ...shadows.card },
  formTitle: { color: colors.text, fontSize: 14, fontWeight: "900", marginBottom: spacing.sm },
  formInput: { minHeight: 46, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream, paddingHorizontal: spacing.md, color: colors.text, fontSize: 12, marginBottom: spacing.sm },
  saveSubmit: { alignItems: "center", justifyContent: "center", minHeight: 44, borderRadius: radii.pill, backgroundColor: colors.purple, marginTop: spacing.sm },
  saveSubmitText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  favoriteLoader: { margin: spacing.md },
  favoriteCard: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.sm, marginBottom: spacing.xs, ...shadows.card },
  storeLogoSmall: { width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: radii.sm },
  favoriteCopy: { flex: 1 },
  favoriteTitle: { color: colors.text, fontSize: 12, fontWeight: "900" },
  favoriteStore: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  favoriteOpen: { borderRadius: radii.pill, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  favoriteOpenText: { color: colors.purple, fontSize: 10, fontWeight: "900" },
  favoriteRemove: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  favoriteRemoveText: { color: colors.textMuted, fontSize: 20 },
  disclosure: { color: colors.textMuted, fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: spacing.lg },
  pressed: { opacity: 0.78 }
});
