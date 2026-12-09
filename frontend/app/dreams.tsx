import { useCallback, useState } from "react";
import * as Clipboard from "expo-clipboard";
import * as ExpoLinking from "expo-linking";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../components/BrandMark";
import DatePickerField, { toIsoDate } from "../components/DatePickerField";
import { apiClient } from "../services/api-client";
import { colors, radii, shadows, spacing } from "../theme/tokens";

type DreamSupporter = {
  id: string;
  contributorName: string;
  amount: number;
  avatarUrl: string | null;
};

type Dream = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetBudget: number;
  targetDate: string | null;
  collectedAmount: number;
  paidAmount: number;
  personalSavingsAmount: number;
  progress: number;
  paymentsEnabled: boolean;
  publiclyVisible: boolean;
  showContributorNames: boolean;
  showContributionAmounts: boolean;
  allowAnonymousContributions: boolean;
  showSupporterMessages: boolean;
  contributors: DreamSupporter[];
  shareCode: string;
  createdAt: string | null;
};

type UpiIdResponse = { upiId: string | null };

type DreamForm = {
  title: string;
  description: string;
  imageUrl: string | null;
  targetBudget: string;
  targetDate: string;
  publiclyVisible: boolean;
  showContributorNames: boolean;
  showContributionAmounts: boolean;
  allowAnonymousContributions: boolean;
  showSupporterMessages: boolean;
};

const emptyForm: DreamForm = {
  title: "",
  description: "",
  imageUrl: null,
  targetBudget: "",
  targetDate: "",
  publiclyVisible: true,
  showContributorNames: true,
  showContributionAmounts: true,
  allowAnonymousContributions: true,
  showSupporterMessages: true
};

function shareUrl(shareCode: string) {
  return ExpoLinking.createURL(`/dream/${shareCode}`);
}

function money(value: number) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function contributorInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "♡";
}

function dreamEncouragement(progress: number) {
  if (progress >= 100) return "You made it — dream achieved! ✨";
  if (progress >= 75) return "So close! Your dream is within reach.";
  if (progress >= 50) return "Look how far you’ve come ✨";
  if (progress >= 25) return "Every little contribution brings you closer ✨";
  return "Your dream journey starts here 💜";
}

type SettingToggleProps = {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

function SettingToggle({ title, description, value, onChange }: SettingToggleProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.settingToggle}
    >
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <View style={[styles.settingSwitch, value && styles.settingSwitchOn]}>
        <View style={[styles.settingThumb, value && styles.settingThumbOn]} />
      </View>
    </Pressable>
  );
}

export default function DreamsScreen() {
  const router = useRouter();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formVisible, setFormVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DreamForm>(emptyForm);
  const [savedUpiId, setSavedUpiId] = useState<string | null>(null);
  const [upiDraft, setUpiDraft] = useState("");
  const [upiLoading, setUpiLoading] = useState(true);
  const [upiSaving, setUpiSaving] = useState(false);
  const [upiError, setUpiError] = useState("");
  const [upiLoadError, setUpiLoadError] = useState("");
  const [upiSuccess, setUpiSuccess] = useState("");
  const [upiEditing, setUpiEditing] = useState(false);
  const [confirmUpiRemoval, setConfirmUpiRemoval] = useState(false);
  const [upiExpanded, setUpiExpanded] = useState(false);
  const [savingsDreamId, setSavingsDreamId] = useState<string | null>(null);
  const [savingsAmount, setSavingsAmount] = useState("");
  const [savingsMessage, setSavingsMessage] = useState("");
  const [savingsSaving, setSavingsSaving] = useState(false);
  const [expandedSupporters, setExpandedSupporters] = useState<Record<string, boolean>>({});

  const loadDreams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiClient<Dream[]>("/dreams");
      setDreams(response.data ?? []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your dreams.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUpiId = useCallback(async () => {
    setUpiLoading(true);
    setUpiLoadError("");
    try {
      const response = await apiClient<UpiIdResponse>("/profile/upi-id");
      if (!response.data) throw new Error("Could not load your UPI ID.");
      setSavedUpiId(response.data.upiId);
      setUpiDraft(response.data.upiId ?? "");
      setUpiEditing(false);
      setConfirmUpiRemoval(false);
      setUpiError("");
    } catch (requestError) {
      setUpiLoadError(requestError instanceof Error ? requestError.message : "Could not load your UPI ID.");
    } finally {
      setUpiLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadDreams();
    void loadUpiId();
  }, [loadDreams, loadUpiId]));

  function startCreate() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setFormVisible(true);
  }

  function startEdit(dream: Dream) {
    setForm({
      title: dream.title,
      description: dream.description ?? "",
      imageUrl: dream.imageUrl,
      targetBudget: String(dream.targetBudget),
      targetDate: dream.targetDate ?? "",
      publiclyVisible: dream.publiclyVisible,
      showContributorNames: dream.showContributorNames,
      showContributionAmounts: dream.showContributionAmounts,
      allowAnonymousContributions: dream.allowAnonymousContributions,
      showSupporterMessages: dream.showSupporterMessages
    });
    setEditingId(dream.id);
    setError("");
    setFormVisible(true);
  }

  async function chooseImage() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Photo access needed", "Allow Wishora to access your gallery to choose a dream image.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.45,
        base64: true
      });
      if (result.canceled) return;
      const photo = result.assets[0];
      if (!photo.base64 || (photo.mimeType !== "image/jpeg" && photo.mimeType !== "image/png")) {
        Alert.alert("Image not supported", "Choose a JPEG or PNG image.");
        return;
      }
      const imageUrl = `data:${photo.mimeType};base64,${photo.base64}`;
      if (imageUrl.length > 1_000_000) {
        Alert.alert("Image is too large", "Choose a smaller photo for this dream.");
        return;
      }
      setForm((current) => ({ ...current, imageUrl }));
    } catch {
      Alert.alert("Photo unavailable", "Could not open your gallery. Please try again.");
    }
  }

  async function saveDream() {
    const targetBudget = Number(form.targetBudget);
    if (!form.title.trim()) {
      setError("Enter a name for your dream.");
      return;
    }
    if (!Number.isFinite(targetBudget) || targetBudget <= 0 || targetBudget > 9_999_999_999.99) {
      setError("Enter a target budget greater than zero.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await apiClient<Dream>(editingId ? `/dreams/${editingId}` : "/dreams", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || null,
          imageUrl: form.imageUrl,
          targetBudget,
          targetDate: form.targetDate || null,
          publiclyVisible: form.publiclyVisible,
          showContributorNames: form.showContributorNames,
          showContributionAmounts: form.showContributionAmounts,
          allowAnonymousContributions: form.allowAnonymousContributions,
          showSupporterMessages: form.showSupporterMessages
        })
      });
      if (!response.data) throw new Error("The dream could not be saved.");
      setFormVisible(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadDreams();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your dream.");
    } finally {
      setSaving(false);
    }
  }

  async function saveUpiId() {
    const value = upiDraft.trim();
    if (!/^[A-Za-z0-9._-]{2,100}@[A-Za-z][A-Za-z0-9]{1,30}$/.test(value)) {
      setUpiError("Enter a valid UPI ID, for example name@bank.");
      return;
    }
    setUpiSaving(true);
    setUpiError("");
    setUpiSuccess("");
    try {
      const response = await apiClient<UpiIdResponse>("/profile/upi-id", {
        method: "PUT",
        body: JSON.stringify({ upiId: value })
      });
      if (!response.data) throw new Error("Your UPI ID could not be saved.");
      setSavedUpiId(response.data.upiId);
      setUpiDraft(response.data.upiId ?? "");
      setUpiEditing(false);
      setUpiSuccess("UPI ID saved successfully.");
    } catch (requestError) {
      setUpiError(requestError instanceof Error ? requestError.message : "Could not save your UPI ID.");
    } finally {
      setUpiSaving(false);
    }
  }

  async function removeUpiId() {
    setUpiSaving(true);
    setUpiError("");
    setUpiSuccess("");
    try {
      await apiClient<UpiIdResponse>("/profile/upi-id", { method: "DELETE" });
      setSavedUpiId(null);
      setUpiDraft("");
      setUpiEditing(false);
      setConfirmUpiRemoval(false);
      setUpiSuccess("UPI ID removed.");
    } catch (requestError) {
      setUpiError(requestError instanceof Error ? requestError.message : "Could not remove your UPI ID.");
    } finally {
      setUpiSaving(false);
    }
  }

  async function copyUpiId() {
    if (!savedUpiId) return;
    try {
      await Clipboard.setStringAsync(savedUpiId);
      Alert.alert("UPI ID copied", "Your UPI ID is ready to share.");
    } catch {
      Alert.alert("Could not copy UPI ID", "Please try copying it again.");
    }
  }

  function editUpiId() {
    setUpiDraft(savedUpiId ?? "");
    setUpiEditing(true);
    setConfirmUpiRemoval(false);
    setUpiError("");
    setUpiSuccess("");
  }

  async function addPersonalSavings(dream: Dream) {
    const amount = Number(savingsAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a savings amount greater than zero.");
      return;
    }
    if (amount + Number(dream.collectedAmount) > Number(dream.targetBudget)) {
      setError("That amount is greater than the remaining goal.");
      return;
    }
    setSavingsSaving(true);
    setError("");
    try {
      const response = await apiClient<Dream>(`/dreams/${dream.id}/personal-savings`, {
        method: "POST",
        body: JSON.stringify({ amount, message: savingsMessage.trim() || null })
      });
      if (!response.data) throw new Error("The savings entry could not be added.");
      setSavingsDreamId(null);
      setSavingsAmount("");
      setSavingsMessage("");
      await loadDreams();
      Alert.alert("Savings added", "This updates your dream progress only. No payment was made.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not add personal savings.");
    } finally {
      setSavingsSaving(false);
    }
  }

  function deleteDream(dream: Dream) {
    Alert.alert("Delete this dream?", `“${dream.title}” and its contribution records will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiClient<void>(`/dreams/${dream.id}`, { method: "DELETE" });
            setDreams((current) => current.filter((item) => item.id !== dream.id));
          } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Could not delete the dream.");
          }
        }
      }
    ]);
  }

  async function copyLink(dream: Dream) {
    if (!dream.publiclyVisible) {
      Alert.alert("This dream is private", "Turn on share-link visibility in Edit before sharing this dream.");
      return;
    }
    try {
      await Clipboard.setStringAsync(shareUrl(dream.shareCode));
      Alert.alert("Dream link copied", "Anyone with the link can view the dream and contribute using your UPI ID.");
    } catch {
      Alert.alert("Could not copy link", "Please try copying the dream link again.");
    }
  }

  async function shareDream(dream: Dream) {
    if (!dream.publiclyVisible) {
      Alert.alert("This dream is private", "Turn on share-link visibility in Edit before sharing this dream.");
      return;
    }
    try {
      await Share.share({
        title: `Help ${dream.title} come true`,
        message: `Help me reach my dream: ${dream.title}\n${shareUrl(dream.shareCode)}\nPay directly to my UPI ID through your UPI app.`
      });
    } catch {
      Alert.alert("Could not share dream", "Please try sharing the dream again.");
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <BrandMark compact />
          <View style={styles.topbarSpacer} />
        </View>

        <View style={styles.heading}>
          <Text style={styles.title}>Dreams are better when shared ✨</Text>
          <Text style={styles.subtitle}>Little by little, your favourite dreams can come true.</Text>
        </View>

        {error ? (
          <View accessibilityRole="alert" style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => setError("")}><Text style={styles.dismiss}>Dismiss</Text></Pressable>
          </View>
        ) : null}

        {!formVisible ? (
          <Pressable accessibilityRole="button" onPress={startCreate} style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}>
            <View style={styles.createIcon}><Text style={styles.createPlus}>✦</Text></View>
            <View style={styles.createCopy}>
              <Text style={styles.createTitle}>Have a dream in mind?</Text>
              <Text style={styles.createSubtitle}>Share it with your people.</Text>
            </View>
            <View style={styles.createArrowCircle}><Text style={styles.createArrow}>＋</Text></View>
          </Pressable>
        ) : (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>{editingId ? "Edit your dream" : "Create a dream"}</Text>
            <Text style={styles.label}>Dream image</Text>
            <View style={styles.imageRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Choose dream image from gallery" onPress={() => void chooseImage()}>
                {form.imageUrl
                  ? <Image source={{ uri: form.imageUrl }} style={styles.imagePreview} />
                  : <View style={styles.imagePlaceholder}><Text style={styles.imagePlaceholderText}>＋</Text></View>}
              </Pressable>
              <View style={styles.imageCopy}>
                <Text style={styles.imageHint}>Add a photo that shows what you’re dreaming of.</Text>
                <Pressable accessibilityRole="button" onPress={() => void chooseImage()}>
                  <Text style={styles.imageAction}>{form.imageUrl ? "Change image" : "Choose from gallery"}</Text>
                </Pressable>
                {form.imageUrl ? (
                  <Pressable accessibilityRole="button" onPress={() => setForm((current) => ({ ...current, imageUrl: null }))}>
                    <Text style={styles.removeImage}>Remove image</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
            <Text style={styles.label}>Dream name</Text>
            <TextInput value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} maxLength={120} placeholder="What are you dreaming of?" placeholderTextColor={colors.textMuted} style={styles.input} />
            <Text style={styles.label}>Description</Text>
            <TextInput value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} maxLength={1000} multiline placeholder="Share why this dream matters to you" placeholderTextColor={colors.textMuted} style={[styles.input, styles.multiline]} textAlignVertical="top" />
            <Text style={styles.label}>Target budget (₹)</Text>
            <TextInput value={form.targetBudget} onChangeText={(targetBudget) => setForm((current) => ({ ...current, targetBudget: targetBudget.replace(/[^\d.]/g, "") }))} keyboardType="decimal-pad" placeholder="For example, 50000" placeholderTextColor={colors.textMuted} style={styles.input} />
            <View style={styles.dateFieldRow}>
              <DatePickerField
                label="Target date (optional)"
                value={form.targetDate}
                minimumDate={toIsoDate(new Date())}
                onChange={(targetDate) => setForm((current) => ({ ...current, targetDate }))}
              />
              {form.targetDate ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove target date"
                  onPress={() => setForm((current) => ({ ...current, targetDate: "" }))}
                  style={styles.clearDateButton}
                >
                  <Text style={styles.clearDateText}>Clear</Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.settingsLabel}>Dream privacy</Text>
            <View style={styles.privacySettings}>
              <SettingToggle
                title="Visible to people with the share link"
                description="Turn off to make this dream private, including its existing link."
                value={form.publiclyVisible}
                onChange={(publiclyVisible) => setForm((current) => ({ ...current, publiclyVisible }))}
              />
              <SettingToggle
                title="Show supporter names"
                description="Hide names and avatars from shared dream visitors."
                value={form.showContributorNames}
                onChange={(showContributorNames) => setForm((current) => ({ ...current, showContributorNames }))}
              />
              <SettingToggle
                title="Show contribution amounts"
                description="Hide raised totals, progress, and individual contribution amounts."
                value={form.showContributionAmounts}
                onChange={(showContributionAmounts) => setForm((current) => ({ ...current, showContributionAmounts }))}
              />
              <SettingToggle
                title="Allow anonymous contributions"
                description="Let supporters hide their name from other visitors."
                value={form.allowAnonymousContributions}
                onChange={(allowAnonymousContributions) => setForm((current) => ({ ...current, allowAnonymousContributions }))}
              />
              <SettingToggle
                title="Show supporter messages"
                description="Messages remain visible only to you when turned off."
                value={form.showSupporterMessages}
                onChange={(showSupporterMessages) => setForm((current) => ({ ...current, showSupporterMessages }))}
              />
            </View>
            <Text style={styles.paymentNote}>Contributors can pay you directly using the UPI ID in your dream settings. Your own savings can be tracked without a payment.</Text>
            <View style={styles.formActions}>
              <Pressable accessibilityRole="button" onPress={() => { setFormVisible(false); setError(""); }} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => void saveDream()} style={[styles.saveButton, saving && styles.disabled]}>
                {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>{editingId ? "Save changes" : "Create dream"}</Text>}
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.payoutCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: upiExpanded }}
            onPress={() => setUpiExpanded((expanded) => !expanded)}
            style={styles.upiSectionHeader}
          >
            <View style={styles.upiSectionIcon}><Text style={styles.upiSectionIconText}>♡</Text></View>
            <View style={styles.upiSectionCopy}>
              <Text style={styles.upiSectionTitle}>Your contribution details</Text>
              <Text style={styles.upiSectionSummary}>
                {upiLoading ? "Checking your saved details…" : savedUpiId ? "UPI ID added · tap to manage" : "Add a UPI ID for direct contributions"}
              </Text>
            </View>
            <Text style={styles.upiSectionChevron}>{upiExpanded ? "⌃" : "⌄"}</Text>
          </Pressable>
          {upiExpanded ? (
            <View style={styles.upiSectionBody}>
              {upiLoading ? (
                <View style={styles.upiLoading}>
                  <ActivityIndicator color={colors.purple} />
                  <Text style={styles.payoutStatus}>Loading your saved UPI ID…</Text>
                </View>
              ) : upiLoadError ? (
                <View>
                  <Text accessibilityRole="alert" style={styles.errorText}>{upiLoadError}</Text>
                  <Pressable accessibilityRole="button" onPress={() => void loadUpiId()} style={styles.upiTextButton}>
                    <Text style={styles.cardActionText}>Try again</Text>
                  </Pressable>
                </View>
              ) : upiEditing ? (
                <>
                  <Text style={styles.label}>Your UPI ID</Text>
                  <TextInput
                    value={upiDraft}
                    onChangeText={setUpiDraft}
                    maxLength={255}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="name@bank"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </>
              ) : savedUpiId ? (
                <View style={styles.upiSavedCard}>
                  <View style={styles.upiSavedRow}>
                    <Text style={styles.upiSavedLabel}>UPI ID</Text>
                    <Text selectable numberOfLines={1} style={styles.upiSavedValue}>{savedUpiId}</Text>
                  </View>
                  {confirmUpiRemoval ? (
                    <View style={styles.upiConfirmBox}>
                      <Text style={styles.upiConfirmText}>Remove this UPI ID from your dream settings?</Text>
                      <View style={styles.upiActions}>
                        <Pressable accessibilityRole="button" disabled={upiSaving} onPress={() => setConfirmUpiRemoval(false)} style={styles.upiAction}>
                          <Text style={styles.cancelText}>Keep it</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" disabled={upiSaving} onPress={() => void removeUpiId()} style={styles.upiAction}>
                          {upiSaving ? <ActivityIndicator color={colors.error} /> : <Text style={styles.removeUpiButtonText}>Remove</Text>}
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.upiActions}>
                      <Pressable accessibilityRole="button" onPress={() => void copyUpiId()} style={styles.upiAction}>
                        <Text style={styles.upiActionText}>Copy</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" onPress={editUpiId} style={styles.upiAction}>
                        <Text style={styles.upiActionText}>Edit</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" disabled={upiSaving} onPress={() => setConfirmUpiRemoval(true)} style={styles.upiAction}>
                        <Text style={styles.removeUpiButtonText}>Remove</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.upiEmptyCard}>
                  <Text style={styles.upiEmptyText}>Add your UPI ID so your people can contribute directly to your dreams.</Text>
                  <Pressable accessibilityRole="button" onPress={() => { setUpiDraft(""); setUpiEditing(true); setUpiSuccess(""); }} style={styles.addUpiButton}>
                    <Text style={styles.addUpiButtonText}>＋  Add UPI ID</Text>
                  </Pressable>
                </View>
              )}
              {upiError ? <Text accessibilityRole="alert" style={styles.errorText}>{upiError}</Text> : null}
              {upiSuccess ? <Text accessibilityRole="status" style={styles.upiSuccess}>{upiSuccess}</Text> : null}
              {!upiLoading && !upiLoadError && upiEditing ? (
                <View style={styles.formActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={upiSaving}
                    onPress={() => {
                      setUpiEditing(false);
                      setUpiDraft(savedUpiId ?? "");
                      setUpiError("");
                    }}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelText}>Cancel</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={upiSaving} onPress={() => void saveUpiId()} style={[styles.saveButton, upiSaving && styles.disabled]}>
                    {upiSaving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save UPI ID</Text>}
                  </Pressable>
                </View>
              ) : null}
              <Text style={styles.payoutPrivacy}>Wishora never asks for bank details, passwords, OTPs, or card information.</Text>
              <Text style={styles.payoutPrivacy}>Payments go directly to your UPI account; Wishora does not process or hold money.</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.listHeading}>
          <View style={styles.listHeadingCopy}>
            <Text style={styles.listTitle}>Your dreams</Text>
            <Text style={styles.listSubtitle}>Every little step brings them closer.</Text>
          </View>
          <Text style={styles.count}>{dreams.length}</Text>
        </View>

        {loading ? (
          <View style={styles.loading}><ActivityIndicator color={colors.purple} /><Text style={styles.loadingText}>Loading dreams…</Text></View>
        ) : dreams.length === 0 && !formVisible ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>✦</Text></View>
            <Text style={styles.emptyTitle}>Every big dream starts somewhere.</Text>
            <Text style={styles.emptySubtitle}>Give it a name, share it with your people, and take that first little step.</Text>
            <Pressable accessibilityRole="button" onPress={startCreate} style={({ pressed }) => [styles.emptyCreateButton, pressed && styles.pressed]}>
              <Text style={styles.emptyCreateButtonText}>Create your first dream</Text>
            </Pressable>
          </View>
        ) : dreams.length > 0 ? dreams.map((dream) => (
          <View key={dream.id} style={styles.dreamCard}>
            <Pressable accessibilityRole="button" accessibilityLabel={`View ${dream.title}`} onPress={() => router.push(`/dream/${dream.shareCode}`)} style={styles.dreamMain}>
              {dream.imageUrl
                ? <Image source={{ uri: dream.imageUrl }} style={styles.dreamImage} />
                : <View style={styles.dreamImagePlaceholder}><Text style={styles.dreamImagePlaceholderText}>✦</Text></View>}
              <View style={styles.dreamCopy}>
                <Text numberOfLines={1} style={styles.dreamTitle}>{dream.title}</Text>
                <Text numberOfLines={2} style={styles.dreamDescription}>{dream.description || "A dream worth reaching for"}</Text>
                {dream.targetDate ? <Text style={styles.targetDateText}>Target date · {new Date(`${dream.targetDate}T00:00:00`).toLocaleDateString()}</Text> : null}
                {!dream.publiclyVisible ? <Text style={styles.privateDreamTag}>Private dream</Text> : null}
                <Text style={styles.budgetText}>{money(dream.collectedAmount)} <Text style={styles.budgetMuted}>of {money(dream.targetBudget)}</Text></Text>
                <Text style={styles.savingsBreakdown}>{money(dream.paidAmount)} confirmed · {money(dream.personalSavingsAmount)} saved by you</Text>
              </View>
              <Text style={styles.dreamArrow}>›</Text>
            </Pressable>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, dream.progress))}%` }]} /></View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressPercent}>{Math.round(dream.progress)}% reached</Text>
              <Text style={styles.progressTarget}>{money(Math.max(0, dream.targetBudget - dream.collectedAmount))} remaining</Text>
            </View>
            <Text style={styles.encouragement}>{dreamEncouragement(dream.progress)}</Text>
            <View style={styles.sectionDivider} />
            <View style={styles.supportersHeading}>
              <View style={styles.supportersHeadingCopy}>
                <Text style={styles.supportersTitle}>Dream supporters</Text>
                <Text style={styles.supportersSubtitle}>
                  {dream.contributors.length} confirmed supporter{dream.contributors.length === 1 ? "" : "s"} · a little help makes a big difference.
                </Text>
              </View>
              <View style={styles.supportersTotal}>
                <Text style={styles.supportersTotalLabel}>Confirmed</Text>
                <Text style={styles.supportersTotalAmount}>{money(dream.paidAmount)}</Text>
              </View>
            </View>
            {dream.contributors.length ? (
              <>
                {(expandedSupporters[dream.id] ? dream.contributors : dream.contributors.slice(0, 3)).map((supporter) => (
                  <View key={supporter.id} style={styles.supporterRow}>
                    {supporter.avatarUrl ? (
                      <Image source={{ uri: supporter.avatarUrl }} style={styles.supporterAvatar} />
                    ) : (
                      <View style={styles.supporterInitialsAvatar}>
                        <Text style={styles.supporterInitials}>{contributorInitials(supporter.contributorName)}</Text>
                      </View>
                    )}
                    <Text numberOfLines={1} style={styles.supporterName}>{supporter.contributorName}</Text>
                    <Text style={styles.supporterAmount}>{money(supporter.amount)}</Text>
                  </View>
                ))}
                {dream.contributors.length > 3 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: Boolean(expandedSupporters[dream.id]) }}
                    onPress={() => setExpandedSupporters((current) => ({
                      ...current,
                      [dream.id]: !current[dream.id]
                    }))}
                    style={styles.viewSupportersButton}
                  >
                    <Text style={styles.viewSupportersText}>
                      {expandedSupporters[dream.id] ? "Show fewer contributors" : `View all contributors (${dream.contributors.length})`}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : (
              <Text style={styles.noSupporters}>Your people can be the first to help make this dream come true.</Text>
            )}
            <View style={styles.cardActions}>
              <Pressable accessibilityRole="button" onPress={() => void shareDream(dream)} style={styles.cardAction}><Text style={styles.cardActionText}>Share</Text></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Copy link for ${dream.title}`} onPress={() => void copyLink(dream)} style={styles.cardAction}><Text style={styles.cardActionText}>Copy link</Text></Pressable>
              {!dream.imageUrl ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Add image for ${dream.title}`} onPress={() => startEdit(dream)} style={styles.cardAction}>
                  <Text style={styles.cardActionText}>Add image</Text>
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" onPress={() => startEdit(dream)} style={styles.cardAction}><Text style={styles.cardActionText}>Edit</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => { setSavingsDreamId(savingsDreamId === dream.id ? null : dream.id); setSavingsAmount(""); setSavingsMessage(""); setError(""); }} style={styles.cardAction}><Text style={styles.cardActionText}>Save</Text></Pressable>
            </View>
            <Pressable accessibilityRole="button" onPress={() => deleteDream(dream)} style={styles.deleteButton}>
              <Text style={styles.deleteText}>Delete dream</Text>
            </Pressable>
            {savingsDreamId === dream.id ? (
              <View style={styles.savingsForm}>
                <Text style={styles.payoutPrivacy}>Personal savings only updates your goal progress; no money is charged or moved.</Text>
                <TextInput value={savingsAmount} onChangeText={(value) => setSavingsAmount(value.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" placeholder="Amount saved (₹)" placeholderTextColor={colors.textMuted} style={styles.input} />
                <TextInput value={savingsMessage} onChangeText={setSavingsMessage} maxLength={300} placeholder="Note (optional)" placeholderTextColor={colors.textMuted} style={styles.input} />
                <Pressable accessibilityRole="button" disabled={savingsSaving} onPress={() => void addPersonalSavings(dream)} style={[styles.setupButton, savingsSaving && styles.disabled]}>
                  {savingsSaving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.setupButtonText}>Add savings</Text>}
                </Pressable>
              </View>
            ) : null}
          </View>
        )) : null}
        <Text style={styles.disclosure}>Shared links can be viewed by anyone who has them. Payments go directly to your UPI; contributions are recorded after you confirm receipt.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { width: "100%", maxWidth: 920, alignSelf: "center", paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  topbar: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 30, lineHeight: 34, marginTop: -4 },
  topbarSpacer: { width: 40 },
  heading: { marginTop: spacing.md, marginBottom: spacing.md },
  title: { color: colors.purpleDeep, fontSize: 25, lineHeight: 32, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.xs },
  errorCard: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.errorBackground, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { flex: 1, color: colors.error, fontSize: 12, fontWeight: "700" },
  dismiss: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  createButton: { minHeight: 82, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.purpleSoft, borderColor: colors.purpleTint, borderWidth: 1, borderRadius: radii.xl, padding: spacing.md, ...shadows.card },
  createIcon: { width: 46, height: 46, borderRadius: radii.lg, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  createPlus: { color: colors.purple, fontSize: 25, fontWeight: "900" },
  createCopy: { flex: 1 },
  createTitle: { color: colors.purpleDeep, fontSize: 14, fontWeight: "900" },
  createSubtitle: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  createArrowCircle: { width: 34, height: 34, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  createArrow: { color: colors.purple, fontSize: 20, fontWeight: "700" },
  formCard: { backgroundColor: colors.white, borderRadius: radii.xl, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  formTitle: { color: colors.text, fontSize: 18, fontWeight: "900", marginBottom: spacing.sm },
  label: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginTop: spacing.sm, marginBottom: spacing.xs },
  imageRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.xs },
  imagePreview: { width: 92, height: 74, borderRadius: radii.md, backgroundColor: colors.purpleSoft },
  imagePlaceholder: { width: 92, height: 74, borderRadius: radii.md, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.purpleTint },
  imagePlaceholderText: { color: colors.purple, fontSize: 26, fontWeight: "700" },
  imageCopy: { flex: 1 },
  imageHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  imageAction: { color: colors.purple, fontSize: 11, fontWeight: "900", marginTop: spacing.xs },
  removeImage: { color: colors.error, fontSize: 10, fontWeight: "700", marginTop: spacing.xxs },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.cream, color: colors.text, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 13 },
  multiline: { minHeight: 82, textAlignVertical: "top" },
  dateFieldRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs, marginTop: spacing.sm },
  clearDateButton: { minHeight: 48, justifyContent: "center", paddingHorizontal: spacing.sm, marginBottom: spacing.md },
  clearDateText: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  settingsLabel: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.xs },
  privacySettings: { backgroundColor: colors.cream, borderRadius: radii.md, paddingHorizontal: spacing.sm },
  settingToggle: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: spacing.xs },
  settingCopy: { flex: 1 },
  settingTitle: { color: colors.text, fontSize: 11, fontWeight: "800" },
  settingDescription: { color: colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: 2 },
  settingSwitch: { width: 38, height: 22, justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.border, padding: 3 },
  settingSwitchOn: { backgroundColor: colors.purple },
  settingThumb: { width: 16, height: 16, borderRadius: radii.pill, backgroundColor: colors.white },
  settingThumbOn: { alignSelf: "flex-end" },
  paymentNote: { color: colors.textMuted, fontSize: 10, lineHeight: 15, marginTop: spacing.sm },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: spacing.md },
  payoutCard: { backgroundColor: colors.white, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.sm, marginTop: spacing.md, ...shadows.card },
  upiSectionHeader: { minHeight: 66, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  upiSectionIcon: { width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center" },
  upiSectionIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  upiSectionCopy: { flex: 1 },
  upiSectionTitle: { color: colors.purpleDeep, fontSize: 13, fontWeight: "900" },
  upiSectionSummary: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  upiSectionChevron: { color: colors.purple, fontSize: 20, fontWeight: "900", paddingHorizontal: spacing.xs },
  upiSectionBody: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  payoutStatus: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  payoutPrivacy: { color: colors.textMuted, fontSize: 10, lineHeight: 14, marginTop: spacing.xs },
  upiLoading: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.md },
  upiSavedCard: { borderRadius: radii.md, backgroundColor: colors.purpleSoft, padding: spacing.sm },
  upiSavedRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  upiSavedLabel: { color: colors.purpleDeep, fontSize: 10, fontWeight: "900" },
  upiSavedValue: { flexShrink: 1, color: colors.text, fontSize: 12, fontWeight: "800" },
  upiEmptyCard: { borderRadius: radii.md, backgroundColor: colors.cream, padding: spacing.sm },
  upiEmptyText: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  addUpiButton: { alignSelf: "flex-start", minHeight: 36, justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md, marginTop: spacing.xs },
  addUpiButtonText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  upiActions: { flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: spacing.xs },
  upiAction: { minHeight: 32, minWidth: 54, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.sm },
  upiActionText: { color: colors.purple, fontSize: 10, fontWeight: "900" },
  upiSuccess: { color: colors.success, fontSize: 11, fontWeight: "800", marginTop: spacing.sm },
  upiConfirmBox: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.xs, marginTop: spacing.xs },
  upiConfirmText: { color: colors.text, fontSize: 10, fontWeight: "700" },
  upiTextButton: { alignSelf: "flex-start", paddingVertical: spacing.xs },
  removeUpiButtonText: { color: colors.error, fontSize: 10, fontWeight: "900" },
  setupButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  setupButtonText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  refreshButton: { alignSelf: "center", padding: spacing.xs, marginTop: spacing.xs },
  cancelButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.md },
  cancelText: { color: colors.textMuted, fontSize: 12, fontWeight: "800" },
  saveButton: { minWidth: 130, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md },
  saveText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  disabled: { opacity: 0.6 },
  listHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs, marginTop: spacing.lg, marginBottom: spacing.sm },
  listHeadingCopy: { flex: 1 },
  listTitle: { color: colors.purpleDeep, fontSize: 20, fontWeight: "900" },
  listSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  count: { minWidth: 24, textAlign: "center", color: colors.purple, backgroundColor: colors.purpleSoft, borderRadius: radii.pill, paddingHorizontal: spacing.xs, paddingVertical: 2, fontSize: 11, fontWeight: "900" },
  loading: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.sm, padding: spacing.xl },
  loadingText: { color: colors.textMuted, fontSize: 12 },
  emptyCard: { alignItems: "center", backgroundColor: colors.white, padding: spacing.lg, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.purpleTint, ...shadows.card },
  emptyIcon: { width: 58, height: 58, borderRadius: radii.pill, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  emptyIconText: { color: colors.purple, fontSize: 29 },
  emptyTitle: { color: colors.purpleDeep, fontSize: 16, fontWeight: "900", textAlign: "center", marginTop: spacing.md },
  emptySubtitle: { color: colors.textMuted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: spacing.xs },
  emptyCreateButton: { minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.lg, marginTop: spacing.md },
  emptyCreateButtonText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  dreamCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radii.xl, padding: spacing.sm, marginBottom: spacing.sm, ...shadows.card },
  dreamMain: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dreamImage: { width: 72, height: 72, borderRadius: radii.md, backgroundColor: colors.purpleSoft },
  dreamImagePlaceholder: { width: 72, height: 72, borderRadius: radii.md, backgroundColor: colors.purpleSoft, borderWidth: 1, borderColor: colors.purpleTint, alignItems: "center", justifyContent: "center" },
  dreamImagePlaceholderText: { color: colors.purple, fontSize: 25, fontWeight: "900" },
  dreamCopy: { flex: 1 },
  dreamTitle: { color: colors.purpleDeep, fontSize: 14, fontWeight: "900" },
  dreamDescription: { color: colors.textMuted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  targetDateText: { color: colors.purple, fontSize: 9, fontWeight: "700", marginTop: 3 },
  privateDreamTag: { color: colors.textMuted, fontSize: 9, fontWeight: "800", marginTop: 2 },
  budgetText: { color: colors.purple, fontSize: 12, fontWeight: "900", marginTop: spacing.xs },
  budgetMuted: { color: colors.textMuted, fontWeight: "600" },
  savingsBreakdown: { color: colors.textMuted, fontSize: 9, marginTop: 2 },
  dreamArrow: { color: colors.purple, fontSize: 25 },
  progressTrack: { height: 8, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, overflow: "hidden", marginTop: spacing.sm },
  progressFill: { height: "100%", borderRadius: radii.pill, backgroundColor: colors.purple },
  progressLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  progressPercent: { color: colors.purple, fontSize: 10, fontWeight: "900" },
  progressTarget: { color: colors.textMuted, fontSize: 10 },
  encouragement: { color: colors.purpleDeep, fontSize: 10, fontWeight: "800", marginTop: spacing.sm },
  sectionDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  supportersHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginBottom: spacing.xs },
  supportersHeadingCopy: { flex: 1 },
  supportersTitle: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  supportersSubtitle: { color: colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: 2 },
  supportersTotal: { alignItems: "flex-end", paddingHorizontal: spacing.xs, paddingVertical: 4, borderRadius: radii.sm, backgroundColor: colors.purpleSoft },
  supportersTotalLabel: { color: colors.textMuted, fontSize: 8, fontWeight: "700" },
  supportersTotalAmount: { color: colors.purpleDeep, fontSize: 10, fontWeight: "900", marginTop: 1 },
  supporterRow: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingVertical: 3 },
  supporterAvatar: { width: 28, height: 28, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  supporterInitialsAvatar: { width: 28, height: 28, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.purpleSoft, borderWidth: 1, borderColor: colors.purpleTint },
  supporterInitials: { color: colors.purple, fontSize: 9, fontWeight: "900" },
  supporterName: { flex: 1, color: colors.text, fontSize: 10, fontWeight: "700" },
  supporterAmount: { color: colors.purpleDeep, fontSize: 10, fontWeight: "900", textAlign: "right" },
  viewSupportersButton: { alignSelf: "flex-start", paddingVertical: spacing.xs, paddingHorizontal: spacing.xxs },
  viewSupportersText: { color: colors.purple, fontSize: 10, fontWeight: "900" },
  noSupporters: { color: colors.textMuted, fontSize: 10, lineHeight: 15, paddingVertical: spacing.xs },
  cardActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xxs, borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.sm, paddingTop: spacing.xs },
  savingsForm: { marginTop: spacing.sm, gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  cardAction: { flexGrow: 1, minWidth: 58, alignItems: "center", justifyContent: "center", paddingVertical: spacing.xs, paddingHorizontal: spacing.xxs, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  cardActionText: { color: colors.purpleDeep, fontSize: 10, fontWeight: "900" },
  deleteButton: { alignSelf: "flex-end", paddingVertical: spacing.xxs, paddingHorizontal: spacing.xs, marginTop: spacing.xxs },
  deleteText: { color: colors.textMuted, fontSize: 9, fontWeight: "700" },
  disclosure: { color: colors.textMuted, fontSize: 10, lineHeight: 14, textAlign: "center", marginTop: spacing.md }
});
