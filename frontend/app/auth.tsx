import { useState } from "react";
import { Redirect, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import BrandMark from "../components/BrandMark";
import { apiClient } from "../services/api-client";
import { useAuthStore } from "../stores/auth-store";
import { colors, radii, shadows, sizing, spacing, typography } from "../theme/tokens";
import { AUTHENTICATION_ENABLED } from "../config/feature-flags";

type AuthMode = "signup" | "login";
type AuthStage = "form" | "code" | "success";

const genderOptions = ["Woman", "Man", "Non-binary", "Prefer not to say", "Self-describe"] as const;
type GenderOption = (typeof genderOptions)[number];

interface AuthResponse {
  accessToken: string;
  user: { id: string; email: string };
  notificationSent: boolean;
}

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [stage, setStage] = useState<AuthStage>("form");
  const [username, setUsername] = useState("");
  const [genderOption, setGenderOption] = useState<GenderOption | null>(null);
  const [customGender, setCustomGender] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notificationSent, setNotificationSent] = useState(false);
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const normalizedEmail = email.trim().toLowerCase();

  function validateCredentials() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return "Enter a valid email address to continue.";
    }
    if (password.length < 8 || password.length > 72) {
      return "Your password must be between 8 and 72 characters.";
    }
    return "";
  }

  async function sendSignupCode() {
    setErrorMessage("");
    const credentialsError = validateCredentials();
    const parsedAge = Number(age);
    const gender = genderOption === "Self-describe"
      ? `Self-describe: ${customGender.trim()}`
      : genderOption;

    if (!username.trim() || username.trim().length > 80) {
      setErrorMessage("Enter a username of up to 80 characters.");
      return;
    }
    if (!genderOption || !gender || (genderOption === "Self-describe" && !customGender.trim())) {
      setErrorMessage("Choose a gender option or enter your own.");
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 12 || parsedAge > 120) {
      setErrorMessage("Enter your age (12 to 120).");
      return;
    }
    if (credentialsError) {
      setErrorMessage(credentialsError);
      return;
    }

    setIsLoading(true);
    try {
      await apiClient<{ message: string }>("/auth/request-code", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          intent: "signup",
          username: username.trim(),
          gender,
          age: parsedAge,
          password
        })
      });
      setCode("");
      setStage("code");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to send a verification code.");
    } finally {
      setIsLoading(false);
    }
  }

  async function verifySignupCode() {
    setErrorMessage("");
    if (!/^\d{6}$/.test(code)) {
      setErrorMessage("Enter the six-digit code from your email.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient<AuthResponse>("/auth/verify-code", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail, code })
      });
      await completeAuthentication(response.data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to verify the code.");
    } finally {
      setIsLoading(false);
    }
  }

  async function login() {
    setErrorMessage("");
    const credentialsError = validateCredentials();
    if (credentialsError) {
      setErrorMessage(credentialsError);
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail, password })
      });
      await completeAuthentication(response.data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Wrong email or password.");
    } finally {
      setIsLoading(false);
    }
  }

  async function completeAuthentication(session: AuthResponse | null) {
    if (!session) {
      throw new Error("The server returned an invalid sign-in response.");
    }
    await setSession(session.accessToken, session.user.email);
    setPassword("");
    setCode("");
    setNotificationSent(session.notificationSent);
    setStage("success");
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setStage("form");
    setErrorMessage("");
    setPassword("");
    setCode("");
  }

  if (!AUTHENTICATION_ENABLED) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}><BrandMark /></View>
        <View style={styles.card}>
          <View style={styles.cardAccent} />
          {stage === "success" ? (
            <View style={styles.successContent}>
              <View style={styles.successIcon}><Text style={styles.successIconText}>✓</Text></View>
              <Text style={styles.eyebrow}>{mode === "signup" ? "YOU’RE PART OF WISHORA" : "YOU’RE SIGNED IN"}</Text>
              <Text style={styles.title}>Welcome to Wishora!</Text>
              <Text style={styles.subtitle}>
                {notificationSent
                  ? `${mode === "signup" ? "Your welcome email was sent" : "A sign-in notification was sent"} to ${normalizedEmail}.`
                  : `You’re signed in, but we couldn’t send the ${mode === "signup" ? "welcome email" : "email notification"}.`}
              </Text>
              <ActionButton label="Continue to Wishora" onPress={() => router.replace("/(tabs)")} />
            </View>
          ) : (
            <>
              <View style={styles.titleRow}>
                <View style={styles.titleCopy}>
                  <Text style={styles.eyebrow}>{stage === "code" ? "CHECK YOUR INBOX" : "YOUR JOY STARTS HERE"}</Text>
                  <Text style={styles.title}>
                    {stage === "code" ? "Verify your email" : mode === "signup" ? "Create your account" : "Welcome back"}
                  </Text>
                </View>
                <View style={styles.miniArt}><Text style={styles.miniArtText}>✦</Text></View>
              </View>
              <Text style={styles.subtitle}>
                {stage === "code"
                  ? `Enter the six-digit verification code sent to ${normalizedEmail}.`
                  : mode === "signup"
                    ? "Tell us a little about yourself, then verify your email to join Wishora."
                    : "Log in with the email address and password you used to sign up."}
              </Text>

              {stage === "form" ? (
                <>
                  <View style={styles.modeSwitch} accessibilityRole="tablist">
                    <Pressable
                      accessibilityRole="tab"
                      accessibilityState={{ selected: mode === "signup" }}
                      onPress={() => changeMode("signup")}
                      style={[styles.modeTab, mode === "signup" && styles.modeTabActive]}
                    >
                      <Text style={[styles.modeLabel, mode === "signup" && styles.modeLabelActive]}>Sign up</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="tab"
                      accessibilityState={{ selected: mode === "login" }}
                      onPress={() => changeMode("login")}
                      style={[styles.modeTab, mode === "login" && styles.modeTabActive]}
                    >
                      <Text style={[styles.modeLabel, mode === "login" && styles.modeLabelActive]}>Log in</Text>
                    </Pressable>
                  </View>

                  {mode === "signup" ? (
                    <>
                      <View style={styles.fieldGroup}>
                        <Text style={styles.label}>Username</Text>
                        <TextInput
                          value={username}
                          onChangeText={setUsername}
                          placeholder="What should we call you?"
                          placeholderTextColor={colors.textMuted}
                          accessibilityLabel="Username"
                          autoComplete="nickname"
                          maxLength={80}
                          editable={!isLoading}
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.fieldGroup}>
                        <Text style={styles.label}>Gender</Text>
                        <View style={styles.genderOptions}>
                          {genderOptions.map((option) => (
                            <Pressable
                              key={option}
                              accessibilityRole="button"
                              accessibilityState={{ selected: genderOption === option }}
                              onPress={() => setGenderOption(option)}
                              style={[styles.genderOption, genderOption === option && styles.genderOptionSelected]}
                            >
                              <Text style={[styles.genderLabel, genderOption === option && styles.genderLabelSelected]}>
                                {option}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                      {genderOption === "Self-describe" ? (
                        <View style={styles.fieldGroup}>
                          <Text style={styles.label}>Describe your gender</Text>
                          <TextInput
                            value={customGender}
                            onChangeText={setCustomGender}
                            placeholder="Your gender"
                            placeholderTextColor={colors.textMuted}
                            accessibilityLabel="Describe your gender"
                            maxLength={60}
                            editable={!isLoading}
                            style={styles.input}
                          />
                        </View>
                      ) : null}
                      <View style={styles.fieldGroup}>
                        <Text style={styles.label}>Age</Text>
                        <TextInput
                          value={age}
                          onChangeText={(value) => setAge(value.replace(/\D/g, "").slice(0, 3))}
                          placeholder="12 or older"
                          placeholderTextColor={colors.textMuted}
                          accessibilityLabel="Age"
                          keyboardType="number-pad"
                          maxLength={3}
                          editable={!isLoading}
                          style={styles.input}
                        />
                      </View>
                    </>
                  ) : null}

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Email address</Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      textContentType="emailAddress"
                      accessibilityLabel="Email address"
                      editable={!isLoading}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Password</Text>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="At least 8 characters"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      textContentType={mode === "signup" ? "newPassword" : "password"}
                      accessibilityLabel="Password"
                      secureTextEntry
                      maxLength={72}
                      editable={!isLoading}
                      onSubmitEditing={mode === "signup" ? sendSignupCode : login}
                      style={styles.input}
                    />
                  </View>
                  <ActionButton
                    label={isLoading
                      ? mode === "signup" ? "Sending code..." : "Logging in..."
                      : mode === "signup" ? "Continue to email verification" : "Log in"}
                    onPress={mode === "signup" ? sendSignupCode : login}
                    disabled={isLoading}
                    trailing={<Text style={styles.arrow}>→</Text>}
                  />
                </>
              ) : (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Six-digit verification code</Text>
                    <TextInput
                      value={code}
                      onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      textContentType="oneTimeCode"
                      accessibilityLabel="Six-digit verification code"
                      editable={!isLoading}
                      maxLength={6}
                      style={[styles.input, styles.codeInput]}
                    />
                  </View>
                  <ActionButton
                    label={isLoading ? "Verifying..." : "Verify and create account"}
                    onPress={verifySignupCode}
                    disabled={isLoading}
                    trailing={<Text style={styles.arrow}>→</Text>}
                  />
                  <View style={styles.codeActions}>
                    <Pressable accessibilityRole="button" disabled={isLoading} onPress={sendSignupCode}>
                      <Text style={styles.link}>Resend code</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isLoading}
                      onPress={() => {
                        setStage("form");
                        setCode("");
                        setErrorMessage("");
                      }}
                    >
                      <Text style={styles.link}>Edit signup details</Text>
                    </Pressable>
                  </View>
                </>
              )}

              {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}
              <Text style={styles.terms}>
                {stage === "code"
                  ? "Your code expires after 10 minutes. Never share it with anyone."
                  : mode === "signup"
                    ? "You must be at least 12 years old. Passwords must be at least 8 characters."
                    : "Your password must be at least 8 characters."}
              </Text>
            </>
          )}
        </View>
        <Text style={styles.bottomNote}>A thoughtful little corner of the internet.</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push("/welcome")}>
          <Text style={styles.learnMore}>See how Wishora works</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  brand: { width: "100%", maxWidth: 480, marginBottom: spacing.lg },
  card: { width: "100%", maxWidth: 480, overflow: "hidden", padding: spacing.xl, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, ...shadows.card },
  cardAccent: { height: 7, position: "absolute", top: 0, left: 0, right: 0, backgroundColor: colors.yellow },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  titleCopy: { flex: 1 },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -1, marginTop: spacing.sm },
  miniArt: { width: 54, height: 54, borderRadius: radii.lg, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  miniArtText: { color: colors.purple, fontSize: 30, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 15, lineHeight: 23, marginTop: spacing.md, marginBottom: spacing.lg },
  modeSwitch: { flexDirection: "row", padding: spacing.xxs, marginBottom: spacing.lg, borderRadius: radii.pill, backgroundColor: colors.cream },
  modeTab: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  modeTabActive: { backgroundColor: colors.purple },
  modeLabel: { color: colors.textMuted, fontSize: 14, fontWeight: "800" },
  modeLabelActive: { color: colors.white },
  fieldGroup: { marginBottom: spacing.md },
  label: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: spacing.xs },
  input: { height: sizing.inputHeight, paddingHorizontal: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream, color: colors.text, fontSize: 15 },
  genderOptions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  genderOption: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream },
  genderOptionSelected: { borderColor: colors.purple, backgroundColor: colors.purple },
  genderLabel: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  genderLabelSelected: { color: colors.white },
  codeInput: { fontSize: 24, fontWeight: "800", letterSpacing: 8, textAlign: "center" },
  arrow: { color: colors.purple, fontSize: 22, fontWeight: "700" },
  codeActions: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md },
  link: { color: colors.purple, fontSize: 14, fontWeight: "800", paddingVertical: spacing.xs },
  error: { color: colors.error, fontSize: 13, lineHeight: 19, marginTop: spacing.md },
  terms: { color: colors.textMuted, textAlign: "center", fontSize: 12, lineHeight: 18, marginTop: spacing.md },
  successContent: { alignItems: "center", paddingTop: spacing.md },
  successIcon: { width: 62, height: 62, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.yellow, marginBottom: spacing.md },
  successIconText: { color: colors.purple, fontSize: 34, fontWeight: "900" },
  bottomNote: { color: colors.textMuted, fontSize: 13, fontWeight: "600", marginTop: spacing.lg },
  learnMore: { color: colors.purple, fontSize: 13, fontWeight: "800", marginTop: spacing.sm }
});
