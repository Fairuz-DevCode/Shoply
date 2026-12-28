import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../shared/context/AuthContext';
import { Button, InputField, InputFieldRef } from '../../../shared/components';
import { COLORS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '../../../shared/theme/colors';

export const LoginScreen = () => {
  const { login } = useAuth();
  const router = useRouter();

  const emailRef = useRef<InputFieldRef>(null);
  const passwordRef = useRef<InputFieldRef>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      newErrors.email = 'Email wajib diisi';
    } else if (!email.includes('@')) {
      newErrors.email = 'Format email tidak valid';
    }

    if (!password) {
      newErrors.password = 'Kata sandi wajib diisi';
    } else if (password.length < 6) {
      newErrors.password = 'Kata sandi minimal 6 karakter';
    }

    setErrors(newErrors);

    if (newErrors.email) {
      emailRef.current?.focus();
      return false;
    }
    if (newErrors.password) {
      passwordRef.current?.focus();
      return false;
    }
    return true;
  };

  const handleLogin = async () => {
    if (!validate()) return;

    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);

    if (result.success) {
      router.replace('/(tabs)');
    } else {
      Alert.alert(
        'Gagal Masuk',
        result.message || 'Email atau kata sandi salah. Silakan coba lagi.'
      );
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <SafeAreaView edges={['top']} style={styles.topBanner}>
        <View style={styles.headerContent}>
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge} accessibilityElementsHidden>
              <Ionicons name="bag-handle" size={26} color={COLORS.textLight} />
            </View>
            <View>
              <Text style={styles.brandTitle}>Shoply</Text>
              <Text style={styles.brandSubtitle}>Belanja Mudah, Hemat & Terpercaya</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetContainer}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle} accessibilityRole="header">
                Masuk ke Shoply
              </Text>
              <Text style={styles.mainDesc}>
                Masukkan email dan kata sandi Anda untuk melanjutkan belanja
              </Text>
            </View>

            <InputField
              ref={emailRef}
              label="Alamat Email"
              placeholder="nama@email.com"
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <InputField
              ref={passwordRef}
              label="Kata Sandi"
              placeholder="Minimal 6 karakter"
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              leftIcon="lock-closed-outline"
              rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              rightIconAccessibilityLabel={
                showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
              }
              onRightIconPress={() => setShowPassword((prev) => !prev)}
              secureTextEntry={!showPassword}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <Button
              title="Masuk Sekarang"
              onPress={handleLogin}
              loading={loading}
              fullWidth
              rightIcon="arrow-forward"
              style={styles.submitBtn}
            />

            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>Belum punya akun?</Text>
              <Pressable
                onPress={() => router.push('/(auth)/register')}
                accessibilityRole="button"
                accessibilityLabel="Daftar Akun Baru"
                style={styles.linkButton}
              >
                <Text style={styles.registerHighlight}>Daftar Akun Baru</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  topBanner: {
    backgroundColor: COLORS.primary,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 26,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textLight,
    letterSpacing: 0.4,
  },
  brandSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginTop: 2,
  },
  sheetContainer: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: 28,
    paddingBottom: 40,
  },
  formContainer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  titleSection: {
    marginBottom: SPACING.lg,
  },
  mainTitle: {
    ...TYPOGRAPHY.heading,
    color: COLORS.textPrimary,
  },
  mainDesc: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  submitBtn: {
    marginTop: SPACING.sm,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.lg,
    gap: 4,
  },
  registerPrompt: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  linkButton: {
    minHeight: TOUCH_TARGET.minSize,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  registerHighlight: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
