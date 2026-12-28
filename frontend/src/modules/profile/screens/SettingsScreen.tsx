import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { apiFetch } from '../../../shared/services/api';
import {
  AppHeader,
  Button,
  EmptyState,
  InputField,
  StatusBadge,
  useToast,
} from '../../../shared/components';
import { confirmAction } from '../../orders/utils/orderHelpers';
import { Address } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

interface SettingsScreenProps {
  initialSection?: 'profile' | 'addresses';
}

const mapAddress = (raw: any): Address => ({
  id: String(raw.id),
  label: raw.label || 'Rumah',
  recipientName: raw.recipient_name || raw.recipientName || '',
  phone: raw.phone || '',
  street: raw.street || raw.address || raw.full_address || '',
  city: raw.city || '',
  postalCode: raw.postal_code || raw.postalCode || '',
  isDefault: Boolean(raw.is_default ?? raw.isDefault),
});

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  initialSection = 'profile',
}) => {
  const router = useRouter();
  const { user, token, updateProfile, logout } = useAuth();
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = useState<'profile' | 'addresses'>(initialSection);

  // Edit profile state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Address CRUD state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState('Rumah');
  const [addrRecipient, setAddrRecipient] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [busyAddressId, setBusyAddressId] = useState<string | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const loadAddresses = useCallback(async () => {
    if (!token) return;
    setIsLoadingAddresses(true);
    try {
      const res = await apiFetch<any>('/addresses', { method: 'GET' }, token);
      const rawList = res?.data?.addresses ?? res?.data ?? res?.addresses ?? [];
      if (Array.isArray(rawList)) {
        setAddresses(rawList.map(mapAddress));
      } else {
        setAddresses([]);
      }
    } catch {
      setAddresses([]);
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const handleSaveProfile = async () => {
    const errors: { name?: string; email?: string } = {};
    if (!name.trim()) errors.name = 'Nama lengkap wajib diisi.';
    if (!email.trim() || !email.includes('@')) errors.email = 'Masukkan alamat email yang valid.';

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      return;
    }

    setProfileErrors({});
    setIsSavingProfile(true);
    const result = await updateProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
    });
    setIsSavingProfile(false);

    if (result.success) {
      showToast({ message: 'Profil berhasil diperbarui.', variant: 'success' });
    } else {
      showToast({
        message: result.message || 'Gagal memperbarui profil.',
        variant: 'error',
      });
    }
  };

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAddrLabel('Rumah');
    setAddrRecipient(user?.name || '');
    setAddrPhone(user?.phone || '');
    setAddrStreet('');
    setAddrCity('');
    setAddrPostal('');
    setAddrIsDefault(addresses.length === 0);
    setAddrError(null);
    setShowAddressForm(false);
  };

  const openAddAddress = () => {
    resetAddressForm();
    setShowAddressForm(true);
  };

  const openEditAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setAddrLabel(addr.label);
    setAddrRecipient(addr.recipientName);
    setAddrPhone(addr.phone);
    setAddrStreet(addr.street);
    setAddrCity(addr.city);
    setAddrPostal(addr.postalCode);
    setAddrIsDefault(addr.isDefault);
    setAddrError(null);
    setShowAddressForm(true);
  };

  const handleSaveAddress = async () => {
    if (!token) return;
    if (!addrRecipient.trim() || !addrStreet.trim() || !addrCity.trim()) {
      setAddrError('Nama penerima, alamat lengkap, dan kota wajib diisi.');
      return;
    }

    setAddrError(null);
    setIsSavingAddress(true);
    try {
      const payload = {
        label: addrLabel.trim() || 'Rumah',
        recipient_name: addrRecipient.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        postal_code: addrPostal.trim(),
        is_default: addrIsDefault,
      };

      if (editingAddressId) {
        await apiFetch(
          `/addresses/${editingAddressId}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          token
        );
        showToast({ message: 'Alamat berhasil diperbarui.', variant: 'success' });
      } else {
        await apiFetch(
          '/addresses',
          { method: 'POST', body: JSON.stringify(payload) },
          token
        );
        showToast({ message: 'Alamat baru berhasil ditambahkan.', variant: 'success' });
      }

      resetAddressForm();
      await loadAddresses();
    } catch (err: any) {
      const msg = err?.message || 'Gagal menyimpan alamat.';
      setAddrError(msg);
      showToast({ message: msg, variant: 'error' });
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSetDefault = async (addr: Address) => {
    if (!token) return;
    setBusyAddressId(addr.id);
    try {
      await apiFetch(
        `/addresses/${addr.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            label: addr.label,
            recipient_name: addr.recipientName,
            phone: addr.phone,
            street: addr.street,
            city: addr.city,
            postal_code: addr.postalCode,
            is_default: true,
          }),
        },
        token
      );
      showToast({ message: `${addr.label} ditetapkan sebagai alamat utama.`, variant: 'success' });
      await loadAddresses();
    } catch (err: any) {
      showToast({ message: err?.message || 'Gagal mengatur alamat utama.', variant: 'error' });
    } finally {
      setBusyAddressId(null);
    }
  };

  const handleDeleteAddress = (addr: Address) => {
    confirmAction(
      'Hapus Alamat',
      `Alamat "${addr.label}" (${addr.street}) akan dihapus permanen.`,
      'Hapus Alamat',
      async () => {
        if (!token) return;
        setBusyAddressId(addr.id);
        try {
          await apiFetch(`/addresses/${addr.id}`, { method: 'DELETE' }, token);
          showToast({ message: 'Alamat berhasil dihapus.', variant: 'default' });
          await loadAddresses();
        } catch (err: any) {
          showToast({ message: err?.message || 'Gagal menghapus alamat.', variant: 'error' });
        } finally {
          setBusyAddressId(null);
        }
      },
      true
    );
  };

  const handleLogout = () => {
    confirmAction(
      'Keluar dari Akun',
      'Sesi Anda di perangkat ini akan diakhiri.',
      'Keluar dari Akun',
      async () => {
        await logout();
        router.replace('/(auth)/login');
      },
      true
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title="Pengaturan Akun"
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke halaman profil"
      />

      {/* Section Tabs */}
      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setActiveSection('profile')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeSection === 'profile' }}
          style={({ pressed }) => [
            styles.tabBtn,
            activeSection === 'profile' && styles.tabBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.tabText,
              activeSection === 'profile' && styles.tabTextActive,
            ]}
          >
            Edit Profil
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveSection('addresses')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeSection === 'addresses' }}
          style={({ pressed }) => [
            styles.tabBtn,
            activeSection === 'addresses' && styles.tabBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.tabText,
              activeSection === 'addresses' && styles.tabTextActive,
            ]}
          >
            Alamat Pengiriman ({addresses.length})
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {activeSection === 'profile' ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Informasi Profil
              </Text>
              <InputField
                label="Nama Lengkap"
                placeholder="Masukkan nama lengkap"
                value={name}
                onChangeText={setName}
                error={profileErrors.name}
                autoComplete="name"
                textContentType="name"
              />
              <InputField
                label="Email"
                placeholder="nama@email.com"
                value={email}
                onChangeText={setEmail}
                error={profileErrors.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
              />
              <InputField
                label="Nomor Telepon"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
              />

              <Button
                title="Simpan Perubahan"
                variant="primary"
                fullWidth
                loading={isSavingProfile}
                disabled={isSavingProfile}
                onPress={() => void handleSaveProfile()}
              />
            </View>
          ) : (
            <View>
              {!showAddressForm && (
                <View style={styles.addBtnRow}>
                  <Button
                    title="Tambah Alamat Baru"
                    variant="primary"
                    leftIcon="add-outline"
                    fullWidth
                    onPress={openAddAddress}
                  />
                </View>
              )}

              {showAddressForm && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle} accessibilityRole="header">
                    {editingAddressId ? 'Ubah Alamat' : 'Tambah Alamat Baru'}
                  </Text>
                  <InputField
                    label="Label Alamat"
                    placeholder="Contoh: Rumah, Kantor"
                    value={addrLabel}
                    onChangeText={setAddrLabel}
                  />
                  <InputField
                    label="Nama Penerima"
                    placeholder="Nama lengkap penerima"
                    value={addrRecipient}
                    onChangeText={setAddrRecipient}
                    autoComplete="name"
                  />
                  <InputField
                    label="Nomor Telepon"
                    placeholder="Contoh: 081234567890"
                    value={addrPhone}
                    onChangeText={setAddrPhone}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                  />
                  <InputField
                    label="Alamat Lengkap"
                    placeholder="Nama jalan, nomor rumah, RT/RW"
                    value={addrStreet}
                    onChangeText={setAddrStreet}
                    multiline
                    numberOfLines={2}
                  />
                  <View style={styles.rowInputs}>
                    <View style={styles.flex}>
                      <InputField
                        label="Kota / Kabupaten"
                        placeholder="Jakarta Selatan"
                        value={addrCity}
                        onChangeText={setAddrCity}
                      />
                    </View>
                    <View style={styles.postalInput}>
                      <InputField
                        label="Kode Pos"
                        placeholder="12345"
                        value={addrPostal}
                        onChangeText={setAddrPostal}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setAddrIsDefault((prev) => !prev)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: addrIsDefault }}
                    accessibilityLabel="Jadikan sebagai alamat utama"
                    style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
                  >
                    <Ionicons
                      name={addrIsDefault ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={addrIsDefault ? COLORS.primary : COLORS.textMuted}
                    />
                    <Text style={styles.checkboxLabel}>Jadikan sebagai alamat utama</Text>
                  </Pressable>

                  {addrError ? (
                    <Text style={styles.errorText} accessibilityRole="alert">
                      {addrError}
                    </Text>
                  ) : null}

                  <View style={styles.formActionRow}>
                    <Button
                      title="Batal"
                      variant="outline"
                      onPress={resetAddressForm}
                      style={styles.flex}
                    />
                    <Button
                      title="Simpan Alamat"
                      variant="primary"
                      loading={isSavingAddress}
                      disabled={isSavingAddress}
                      onPress={() => void handleSaveAddress()}
                      style={styles.flex}
                    />
                  </View>
                </View>
              )}

              {isLoadingAddresses ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.loadingText}>Memuat alamat tersimpan...</Text>
                </View>
              ) : addresses.length === 0 && !showAddressForm ? (
                <EmptyState
                  icon="location-outline"
                  title="Belum Ada Alamat Tersimpan"
                  description="Tambahkan alamat pengiriman agar proses checkout lebih cepat."
                  actionLabel="Tambah Alamat"
                  onAction={openAddAddress}
                />
              ) : (
                addresses.map((addr) => {
                  const isBusy = busyAddressId === addr.id;
                  return (
                    <View key={addr.id} style={styles.card}>
                      <View style={styles.addressHeader}>
                        <Text style={styles.addressLabel}>{addr.label}</Text>
                        {addr.isDefault ? (
                          <StatusBadge label="Alamat Utama" variant="success" />
                        ) : null}
                      </View>
                      <Text style={styles.addressRecipient}>
                        {addr.recipientName}
                        {addr.phone ? ` • ${addr.phone}` : ''}
                      </Text>
                      <Text style={styles.addressStreet}>
                        {addr.street}, {addr.city} {addr.postalCode}
                      </Text>

                      <View style={styles.addressActions}>
                        {!addr.isDefault ? (
                          <Button
                            title="Jadikan Utama"
                            variant="secondary"
                            loading={isBusy}
                            disabled={isBusy}
                            onPress={() => void handleSetDefault(addr)}
                          />
                        ) : null}
                        <Button
                          title="Ubah"
                          variant="outline"
                          disabled={isBusy}
                          onPress={() => openEditAddress(addr)}
                        />
                        <Button
                          title="Hapus"
                          variant="danger"
                          disabled={isBusy}
                          onPress={() => handleDeleteAddress(addr)}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* Logout */}
          <View style={styles.logoutSection}>
            <Button
              title="Keluar dari Akun"
              variant="outline"
              leftIcon="log-out-outline"
              fullWidth
              onPress={handleLogout}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  tabBtn: {
    flex: 1,
    minHeight: TOUCH_TARGET.minSize + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  addBtnRow: {
    marginBottom: SPACING.md,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  postalInput: {
    width: 120,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: TOUCH_TARGET.minSize,
    marginBottom: SPACING.sm,
  },
  checkboxLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  formActionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressLabel: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  addressRecipient: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  addressStreet: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addressActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  logoutSection: {
    marginTop: SPACING.sm,
  },
  pressed: {
    opacity: 0.75,
  },
});
