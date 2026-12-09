import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { colors, radii, shadows, sizing, spacing, typography } from "../../theme/tokens";

type Visibility = "PRIVATE" | "PUBLIC";
type WishlistSummary = {
  id: string;
  title: string;
  description: string | null;
  visibility: Visibility;
  itemCount: number;
};
type WishlistItem = {
  id: string;
  wishlistId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productUrl: string | null;
  estimatedPrice: number | null;
  purchased: boolean;
};
type WishlistDetail = WishlistSummary & { items: WishlistItem[] };
type WishlistForm = { title: string; description: string; visibility: Visibility };
type ItemForm = {
  name: string;
  description: string;
  imageUrl: string;
  productUrl: string;
  estimatedPrice: string;
  purchased: boolean;
};

const emptyWishlist: WishlistForm = { title: "", description: "", visibility: "PRIVATE" };
const emptyItem: ItemForm = {
  name: "",
  description: "",
  imageUrl: "",
  productUrl: "",
  estimatedPrice: "",
  purchased: false
};

export default function Wishlists() {
  const router = useRouter();
  const { create } = useLocalSearchParams<{ create?: string }>();
  const [wishlists, setWishlists] = useState<WishlistSummary[]>([]);
  const [selected, setSelected] = useState<WishlistDetail | null>(null);
  const [wishlistForm, setWishlistForm] = useState<WishlistForm>(emptyWishlist);
  const [itemForm, setItemForm] = useState<ItemForm>(emptyItem);
  const [editingWishlist, setEditingWishlist] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showWishlistForm, setShowWishlistForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refreshWishlists = useCallback(async (selectedId?: string, selectFirst = false) => {
    try {
      setError("");
      const response = await apiClient<WishlistSummary[]>("/wishlists");
      const values = response.data ?? [];
      setWishlists(values);
      if (selectedId) {
        const detail = await apiClient<WishlistDetail>(`/wishlists/${selectedId}`);
        setSelected(detail.data);
      } else if (selectFirst && values.length > 0) {
        const detail = await apiClient<WishlistDetail>(`/wishlists/${values[0].id}`);
        setSelected(detail.data);
      } else if (values.length === 0) {
        setSelected(null);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your wishlists.");
    }
  }, []);

  useEffect(() => {
    void refreshWishlists(undefined, true);
  }, [refreshWishlists]);

  useEffect(() => {
    if (create === "1") {
      startCreateWishlist();
      router.setParams({ create: undefined });
    }
  }, [create, router]);

  async function selectWishlist(id: string) {
    setBusy(true);
    try {
      const response = await apiClient<WishlistDetail>(`/wishlists/${id}`);
      setSelected(response.data);
      setShowItemForm(false);
      setShowWishlistForm(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load this wishlist.");
    } finally {
      setBusy(false);
    }
  }

  function startCreateWishlist() {
    setWishlistForm(emptyWishlist);
    setEditingWishlist(false);
    setShowWishlistForm(true);
    setShowItemForm(false);
  }

  function startEditWishlist() {
    if (!selected) return;
    setWishlistForm({
      title: selected.title,
      description: selected.description ?? "",
      visibility: selected.visibility
    });
    setEditingWishlist(true);
    setShowWishlistForm(true);
    setShowItemForm(false);
  }

  async function saveWishlist() {
    if (!wishlistForm.title.trim()) {
      setError("Enter a name for your wishlist.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiClient<WishlistDetail>(
        editingWishlist && selected ? `/wishlists/${selected.id}` : "/wishlists",
        {
          method: editingWishlist ? "PUT" : "POST",
          body: JSON.stringify({ ...wishlistForm, title: wishlistForm.title.trim() })
        }
      );
      setShowWishlistForm(false);
      await refreshWishlists(response.data?.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your wishlist.");
    } finally {
      setBusy(false);
    }
  }

  function deleteWishlist() {
    if (!selected) return;
    Alert.alert("Delete wishlist?", "This also removes all items in it.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await apiClient<void>(`/wishlists/${selected.id}`, { method: "DELETE" });
              const nextWishlist = wishlists.find((wishlist) => wishlist.id !== selected.id);
              await refreshWishlists(nextWishlist?.id);
            } catch (requestError) {
              setError(requestError instanceof Error ? requestError.message : "Could not delete the wishlist.");
            } finally {
              setBusy(false);
            }
          })();
        }
      }
    ]);
  }

  function startAddItem() {
    setItemForm(emptyItem);
    setEditingItemId(null);
    setShowItemForm(true);
    setShowWishlistForm(false);
  }

  function startEditItem(item: WishlistItem) {
    setItemForm({
      name: item.name,
      description: item.description ?? "",
      imageUrl: item.imageUrl ?? "",
      productUrl: item.productUrl ?? "",
      estimatedPrice: item.estimatedPrice?.toString() ?? "",
      purchased: item.purchased
    });
    setEditingItemId(item.id);
    setShowItemForm(true);
    setShowWishlistForm(false);
  }

  async function saveItem() {
    if (!selected || !itemForm.name.trim()) {
      setError("Enter a name for this item.");
      return;
    }
    const price = itemForm.estimatedPrice.trim();
    if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setError("Enter a valid estimated price.");
      return;
    }
    setBusy(true);
    try {
      await apiClient<WishlistItem>(
        `/wishlists/${selected.id}/items${editingItemId ? `/${editingItemId}` : ""}`,
        {
          method: editingItemId ? "PUT" : "POST",
          body: JSON.stringify({
            ...itemForm,
            name: itemForm.name.trim(),
            imageUrl: itemForm.imageUrl.trim() || null,
            productUrl: itemForm.productUrl.trim() || null,
            estimatedPrice: price ? Number(price) : null
          })
        }
      );
      setShowItemForm(false);
      await refreshWishlists(selected.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this item.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(itemId: string) {
    if (!selected) return;
    setBusy(true);
    try {
      await apiClient<void>(`/wishlists/${selected.id}/items/${itemId}`, { method: "DELETE" });
      await refreshWishlists(selected.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove this item.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePurchased(item: WishlistItem) {
    if (!selected) return;
    try {
      await apiClient<WishlistItem>(`/wishlists/${selected.id}/items/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          description: item.description,
          imageUrl: item.imageUrl,
          productUrl: item.productUrl,
          estimatedPrice: item.estimatedPrice,
          purchased: !item.purchased
        })
      });
      await refreshWishlists(selected.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update purchase status.");
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <BrandMark compact />
          <Pressable accessibilityRole="button" onPress={startCreateWishlist} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>＋ New wishlist</Text>
          </Pressable>
        </View>
        <Text style={styles.eyebrow}>YOUR LITTLE WISH BOOK</Text>
        <Text style={styles.title}>Wishlists</Text>
        <Text style={styles.subtitle}>Save the things you would love, all in one place.</Text>

        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => setError("")}><Text style={styles.dismiss}>Dismiss</Text></Pressable>
          </View>
        )}

        {showWishlistForm && (
          <View style={styles.formCard}>
            <Text style={styles.cardTitle}>{editingWishlist ? "Edit wishlist" : "Create a wishlist"}</Text>
            <Field label="Name" value={wishlistForm.title} onChangeText={(title) => setWishlistForm({ ...wishlistForm, title })} placeholder="Birthday wishes" />
            <Field label="Description" value={wishlistForm.description} onChangeText={(description) => setWishlistForm({ ...wishlistForm, description })} placeholder="A few things I have in mind" multiline />
            <Text style={styles.fieldLabel}>Visibility</Text>
            <View style={styles.choiceRow}>
              {(["PRIVATE", "PUBLIC"] as Visibility[]).map((visibility) => (
                <Choice key={visibility} label={visibility === "PRIVATE" ? "Private" : "Public"} selected={wishlistForm.visibility === visibility} onPress={() => setWishlistForm({ ...wishlistForm, visibility })} />
              ))}
            </View>
            <View style={styles.buttonRow}>
              <SecondaryButton label="Cancel" onPress={() => setShowWishlistForm(false)} />
              <PrimaryButton label={editingWishlist ? "Save changes" : "Create"} onPress={saveWishlist} disabled={busy} />
            </View>
          </View>
        )}

        {busy && wishlists.length === 0 ? <ActivityIndicator color={colors.purple} style={styles.loader} /> : null}
        {wishlists.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.listRow}>
            {wishlists.map((wishlist) => (
              <Pressable key={wishlist.id} onPress={() => void selectWishlist(wishlist.id)} style={[styles.listCard, selected?.id === wishlist.id && styles.listCardSelected]}>
                <Text style={styles.listIcon}>♡</Text>
                <Text numberOfLines={1} style={styles.listTitle}>{wishlist.title}</Text>
                <Text style={styles.listMeta}>{wishlist.itemCount} {wishlist.itemCount === 1 ? "item" : "items"} · {wishlist.visibility.toLowerCase()}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {selected ? (
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <View style={styles.detailCopy}>
                <Text style={styles.eyebrow}>{selected.visibility === "PUBLIC" ? "PUBLIC WISHLIST" : "PRIVATE WISHLIST"}</Text>
                <Text style={styles.detailTitle}>{selected.title}</Text>
                {!!selected.description && <Text style={styles.itemDescription}>{selected.description}</Text>}
              </View>
              <View style={styles.actionStack}>
                <TextButton label="Edit" onPress={startEditWishlist} />
                <TextButton label="Delete" danger onPress={deleteWishlist} />
              </View>
            </View>
            <View style={styles.itemsHeader}>
              <Text style={styles.sectionTitle}>Your wishes</Text>
              <PrimaryButton label="＋ Add item" onPress={startAddItem} />
            </View>

            {showItemForm && (
              <View style={styles.itemForm}>
                <Text style={styles.cardTitle}>{editingItemId ? "Edit item" : "Add an item"}</Text>
                <Field label="Name" value={itemForm.name} onChangeText={(name) => setItemForm({ ...itemForm, name })} placeholder="What are you wishing for?" />
                <Field label="Description" value={itemForm.description} onChangeText={(description) => setItemForm({ ...itemForm, description })} placeholder="Details to help people find it" multiline />
                <Field label="Image URL" value={itemForm.imageUrl} onChangeText={(imageUrl) => setItemForm({ ...itemForm, imageUrl })} placeholder="https://..." autoCapitalize="none" />
                <Field label="Product URL" value={itemForm.productUrl} onChangeText={(productUrl) => setItemForm({ ...itemForm, productUrl })} placeholder="https://..." autoCapitalize="none" />
                <Field label="Estimated price" value={itemForm.estimatedPrice} onChangeText={(estimatedPrice) => setItemForm({ ...itemForm, estimatedPrice })} placeholder="0.00" keyboardType="decimal-pad" />
                <Choice label={itemForm.purchased ? "Purchased" : "Not purchased"} selected={itemForm.purchased} onPress={() => setItemForm({ ...itemForm, purchased: !itemForm.purchased })} />
                <View style={styles.buttonRow}>
                  <SecondaryButton label="Cancel" onPress={() => setShowItemForm(false)} />
                  <PrimaryButton label={editingItemId ? "Save changes" : "Add item"} onPress={saveItem} disabled={busy} />
                </View>
              </View>
            )}

            {selected.items.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>♡</Text>
                <Text style={styles.emptyTitle}>A lovely list starts here.</Text>
                <Text style={styles.emptyCopy}>Add your first wish and keep it close.</Text>
              </View>
            ) : selected.items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.itemImage} /> : <View style={styles.itemImagePlaceholder}><Text style={styles.itemImageIcon}>♡</Text></View>}
                <View style={styles.itemCopy}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {!!item.description && <Text style={styles.itemDescription}>{item.description}</Text>}
                  {item.estimatedPrice != null && <Text style={styles.price}>Estimated price: {Number(item.estimatedPrice).toFixed(2)}</Text>}
                  {!!item.productUrl && <Text numberOfLines={1} style={styles.linkText}>{item.productUrl}</Text>}
                  <View style={styles.itemActions}>
                    <TextButton label={item.purchased ? "Purchased ✓" : "Mark purchased"} onPress={() => void togglePurchased(item)} />
                    <TextButton label="Edit" onPress={() => startEditItem(item)} />
                    <TextButton label="Remove" danger onPress={() => void deleteItem(item.id)} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : wishlists.length === 0 && !showWishlistForm ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>♡</Text>
            <Text style={styles.emptyTitle}>Your wish book is waiting.</Text>
            <Text style={styles.emptyCopy}>Create a wishlist to start collecting ideas.</Text>
            <PrimaryButton label="Create your first wishlist" onPress={startCreateWishlist} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  keyboardType?: "default" | "decimal-pad";
  autoCapitalize?: "none" | "sentences";
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={props.multiline}
        keyboardType={props.keyboardType ?? "default"}
        autoCapitalize={props.autoCapitalize}
        style={[styles.input, props.multiline && styles.multiline]}
      />
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.primaryButton, disabled && styles.disabled]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.secondaryButton}><Text style={styles.secondaryText}>{label}</Text></Pressable>;
}

function TextButton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress}><Text style={[styles.textButton, danger && styles.dangerText]}>{label}</Text></Pressable>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl, maxWidth: sizing.contentMaxWidth, width: "100%", alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, marginBottom: spacing.lg },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 36, lineHeight: 42, fontWeight: "900", letterSpacing: -1, marginTop: spacing.xs },
  subtitle: { color: colors.textMuted, fontSize: 15, marginTop: spacing.xs, marginBottom: spacing.lg },
  primaryButton: { backgroundColor: colors.purple, borderRadius: radii.pill, paddingHorizontal: spacing.md, minHeight: 42, alignItems: "center", justifyContent: "center" },
  primaryButtonText: { color: colors.white, fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  errorBox: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm, backgroundColor: colors.errorBackground, padding: spacing.md, borderRadius: radii.md, marginBottom: spacing.md },
  errorText: { color: colors.error, flex: 1, fontSize: 13, fontWeight: "700" },
  dismiss: { color: colors.purple, fontSize: 13, fontWeight: "800" },
  formCard: { backgroundColor: colors.white, padding: spacing.lg, borderRadius: radii.lg, marginBottom: spacing.lg, ...shadows.card },
  cardTitle: { color: colors.text, fontSize: 20, fontWeight: "900", marginBottom: spacing.md },
  field: { marginBottom: spacing.sm },
  fieldLabel: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginBottom: spacing.xs },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, paddingHorizontal: spacing.md, color: colors.text, backgroundColor: colors.cream, fontSize: 14 },
  multiline: { minHeight: 76, paddingTop: spacing.sm, textAlignVertical: "top" },
  choiceRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  choice: { alignSelf: "flex-start", borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.sm, backgroundColor: colors.white },
  choiceSelected: { backgroundColor: colors.purpleTint, borderColor: colors.purple },
  choiceText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  choiceTextSelected: { color: colors.purpleDeep },
  buttonRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  secondaryButton: { minHeight: 42, justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border },
  secondaryText: { color: colors.textMuted, fontSize: 13, fontWeight: "800" },
  loader: { margin: spacing.xl },
  listRow: { gap: spacing.sm, paddingVertical: spacing.sm, marginBottom: spacing.md },
  listCard: { width: 190, backgroundColor: colors.white, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  listCardSelected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  listIcon: { color: colors.purple, fontSize: 22, fontWeight: "900" },
  listTitle: { color: colors.text, fontSize: 15, fontWeight: "900", marginTop: spacing.xs },
  listMeta: { color: colors.textMuted, fontSize: 11, marginTop: spacing.xs, textTransform: "capitalize" },
  detailCard: { backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.lg, ...shadows.card },
  detailHeader: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.md },
  detailCopy: { flex: 1 },
  detailTitle: { color: colors.text, fontSize: 25, fontWeight: "900", marginTop: spacing.xs },
  actionStack: { alignItems: "flex-end", gap: spacing.sm },
  textButton: { color: colors.purple, fontSize: 12, fontWeight: "800" },
  dangerText: { color: colors.error },
  itemsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: spacing.md },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: "900" },
  itemForm: { backgroundColor: colors.purpleSoft, padding: spacing.md, borderRadius: radii.md, marginBottom: spacing.md },
  itemCard: { flexDirection: "row", gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  itemImage: { width: 84, height: 84, borderRadius: radii.md, backgroundColor: colors.purpleTint },
  itemImagePlaceholder: { width: 84, height: 84, borderRadius: radii.md, backgroundColor: colors.purpleTint, alignItems: "center", justifyContent: "center" },
  itemImageIcon: { color: colors.purple, fontSize: 32, fontWeight: "800" },
  itemCopy: { flex: 1 },
  itemName: { color: colors.text, fontSize: 16, fontWeight: "900" },
  itemDescription: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.xs },
  price: { color: colors.purpleDeep, fontSize: 13, fontWeight: "800", marginTop: spacing.xs },
  linkText: { color: colors.purple, fontSize: 12, marginTop: spacing.xs },
  itemActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.sm },
  emptyState: { alignItems: "center", justifyContent: "center", padding: spacing.xl, backgroundColor: colors.white, borderRadius: radii.lg, marginTop: spacing.md, gap: spacing.sm },
  emptyIcon: { color: colors.purple, fontSize: 36, fontWeight: "900" },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: "900", textAlign: "center" },
  emptyCopy: { color: colors.textMuted, fontSize: 13, textAlign: "center", marginBottom: spacing.sm }
});
