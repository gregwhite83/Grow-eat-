import { Children, Fragment, isValidElement, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { colors, radius, spacing } from '@/theme';

/** An inset grouped section: header, rows separated by hairlines, optional footer. */
export function Group({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={{ gap: spacing.xs + spacing.xxs }}>
      {title && (
        <ThemedText variant="sectionHeader" style={{ paddingHorizontal: spacing.lg }}>
          {title}
        </ThemedText>
      )}
      <View
        style={{
          backgroundColor: colors.groupBackground,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          overflow: 'hidden',
        }}>
        {rows.map((row, i) => (
          <Fragment key={row.key ?? i}>
            {i > 0 && (
              <View
                style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: spacing.lg }}
              />
            )}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && (
        <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.lg }}>
          {footer}
        </ThemedText>
      )}
    </View>
  );
}

/**
 * A list row. Leading view, a title with optional subtitle, and a trailing view.
 * Rows that navigate get a chevron and a pressed highlight.
 */
export function Row({
  leading,
  title,
  subtitle,
  trailing,
  badge,
  onPress,
  chevron = !!onPress,
  subtitleLines = 2,
}: {
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  /** Short status shown inside the pressable area, before the chevron. */
  badge?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  /** Most lines of subtitle before it is cut short. */
  subtitleLines?: number;
}) {
  // Trailing controls (e.g. a Water button) sit beside the pressable area, never inside it.
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingLeft: spacing.lg,
          paddingRight: trailing ? spacing.sm : spacing.lg,
          paddingVertical: spacing.md,
          minHeight: 48,
          backgroundColor: pressed ? colors.fill : 'transparent',
        })}>
        {leading}
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <ThemedText variant="body" numberOfLines={1}>
            {title}
          </ThemedText>
          {subtitle && (
            <ThemedText variant="subhead" numberOfLines={subtitleLines}>
              {subtitle}
            </ThemedText>
          )}
        </View>
        {badge}
        {chevron && !trailing && <Icon name="chevron" size={14} color={colors.tertiaryLabel} />}
      </Pressable>
      {trailing && <View style={{ paddingRight: spacing.lg }}>{trailing}</View>}
    </View>
  );
}

/** A label/value row for facts. */
export function ValueRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: spacing.lg,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        minHeight: 48,
        alignItems: 'center',
      }}>
      <ThemedText variant="body">{label}</ThemedText>
      <ThemedText variant="body" selectable style={{ color: colors.secondaryLabel, flexShrink: 1, textAlign: 'right' }}>
        {value}
      </ThemedText>
    </View>
  );
}

/** Plain text inside a group, for empty states and notes. */
export function GroupNote({ children }: { children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
      <ThemedText variant="subhead">{children}</ThemedText>
    </View>
  );
}
