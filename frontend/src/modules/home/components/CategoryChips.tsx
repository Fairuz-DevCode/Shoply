import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../../../shared/services/api';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

interface CategoryChipItem {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const DEFAULT_CATEGORIES = ['Outdoor', 'Electronics', 'Fashion'];

const CATEGORY_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  all: 'grid-outline',
  outdoor: 'compass-outline',
  electronics: 'hardware-chip-outline',
  fashion: 'shirt-outline',
  home: 'home-outline',
  sports: 'football-outline',
  beauty: 'sparkles-outline',
};

const getIconForCategory = (name: string): keyof typeof Ionicons.glyphMap => {
  const key = name.trim().toLowerCase();
  return CATEGORY_ICON_MAP[key] || 'pricetag-outline';
};

const normalizeCategories = (payload: any): string[] => {
  const raw = payload?.data ?? payload?.categories ?? payload;
  if (!Array.isArray(raw)) return [];
  const names = raw
    .map((entry: any) => {
      if (typeof entry === 'string') return entry.trim();
      if (typeof entry?.name === 'string') return entry.name.trim();
      if (typeof entry?.category === 'string') return entry.category.trim();
      return '';
    })
    .filter((name: string) => Boolean(name) && name.toLowerCase() !== 'all' && name.toLowerCase() !== 'semua');

  return Array.from(new Set(names));
};

export interface CategoryChipsProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  categories?: string[];
}

export const CategoryChips: React.FC<CategoryChipsProps> = ({
  selectedCategory,
  onSelectCategory,
  categories: externalCategories,
}) => {
  const [fetchedCategories, setFetchedCategories] = useState<string[]>(DEFAULT_CATEGORIES);

  useEffect(() => {
    if (externalCategories && externalCategories.length > 0) {
      return;
    }

    let isMounted = true;
    const loadCategories = async () => {
      try {
        const res = await apiFetch<any>('/categories', { method: 'GET' });
        const parsed = normalizeCategories(res);
        if (isMounted && parsed.length > 0) {
          setFetchedCategories(parsed);
        }
      } catch {
        // Fallback to DEFAULT_CATEGORIES when /api/categories is unavailable
      }
    };

    void loadCategories();
    return () => {
      isMounted = false;
    };
  }, [externalCategories]);

  const categoryNames =
    externalCategories && externalCategories.length > 0
      ? externalCategories
      : fetchedCategories;

  const chipItems: CategoryChipItem[] = [
    { id: 'all', name: 'Semua', icon: 'grid-outline' },
    ...categoryNames.map((name) => ({
      id: name,
      name,
      icon: getIconForCategory(name),
    })),
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {chipItems.map((cat) => {
          const isSelected =
            selectedCategory.toLowerCase() === cat.id.toLowerCase();

          return (
            <Pressable
              key={cat.id}
              onPress={() => onSelectCategory(cat.id)}
              accessibilityRole="button"
              accessibilityLabel={`Kategori ${cat.name}`}
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.chip,
                isSelected && styles.chipSelected,
                pressed && styles.chipPressed,
              ]}
            >
              <Ionicons
                name={cat.icon}
                size={16}
                color={isSelected ? COLORS.textLight : COLORS.primary}
                style={styles.chipIcon}
              />
              <Text
                style={[styles.chipText, isSelected && styles.chipTextSelected]}
                numberOfLines={1}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  chip: {
    minHeight: TOUCH_TARGET.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipPressed: {
    opacity: 0.85,
  },
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  chipTextSelected: {
    color: COLORS.textLight,
    fontWeight: '700',
  },
});
