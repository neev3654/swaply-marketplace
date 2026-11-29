import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import { BorderRadius, Colors, Spacing } from '@/constants';

interface SkeletonBoxProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = BorderRadius.sm,
  style,
}: SkeletonBoxProps) {
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => {
      animation.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.box,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function ProductCardSkeleton({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  if (layout === 'list') {
    return (
      <View style={styles.listCard}>
        <SkeletonBox width={96} height={96} borderRadius={BorderRadius.md} />
        <View style={styles.listBody}>
          <SkeletonBox width="85%" height={16} />
          <SkeletonBox width="45%" height={18} />
          <SkeletonBox width="65%" height={13} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.gridCard}>
      <SkeletonBox height={132} borderRadius={BorderRadius.md} />
      <View style={styles.gridBody}>
        <SkeletonBox width="90%" height={15} />
        <SkeletonBox width="50%" height={18} />
        <SkeletonBox width="70%" height={12} />
      </View>
    </View>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <View style={styles.profileCard}>
      <SkeletonBox width={60} height={60} borderRadius={BorderRadius.full} />
      <View style={styles.listBody}>
        <SkeletonBox width="60%" height={18} />
        <SkeletonBox width="45%" height={14} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: Colors.skeleton,
  },
  gridCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm + 2,
  },
  gridBody: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  listCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  listBody: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
});
