import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { SahihHadith } from '../domain/hadithCatalog';
import { Colors, withAlpha } from '../theme/colors';
import { FontFamilies } from '../theme/typography';

export const SahihHadithBannerCard = React.memo(function SahihHadithBannerCard({
  hadith,
  onExpand,
  onCycleNext,
}: {
  readonly hadith: SahihHadith;
  readonly onExpand: () => void;
  readonly onCycleNext: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onExpand}
      style={styles.bannerCard}
      testID="hadith_banner_card"
      accessibilityRole="button"
      accessibilityLabel={`${hadith.collection}. Tap to read full narration.`}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text style={styles.collectionTitle} testID="hadith_collection_title">
            {hadith.collection}
          </Text>
          <Text style={styles.referenceText}>{hadith.reference}</Text>
        </View>
        <View style={styles.quoteCircle}>
          <MaterialIcons name="format-quote" size={22} color={Colors.solarGoldDarkInk} />
        </View>
      </View>

      <Text
        style={styles.previewText}
        numberOfLines={3}
        ellipsizeMode="tail"
        testID="hadith_preview_text"
      >
        "{hadith.text}"
      </Text>

      <View style={styles.footerRow}>
        <Text style={styles.tapHint}>Tap to read full narration</Text>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onCycleNext();
          }}
          hitSlop={8}
          style={styles.cycleButton}
          testID="hadith_cycle_button"
          accessibilityRole="button"
          accessibilityLabel="Next hadith"
        >
          <MaterialIcons name="autorenew" size={22} color={Colors.solarGoldDarkInk} />
        </Pressable>
      </View>
    </Pressable>
  );
});

export function SahihHadithExpandedOverlay({
  visible,
  hadith,
  onDismiss,
}: {
  readonly visible: boolean;
  readonly hadith: SahihHadith;
  readonly onDismiss: () => void;
}): React.JSX.Element {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <Pressable
        style={styles.scrim}
        onPress={onDismiss}
        testID="hadith_expanded_overlay"
      >
        <Pressable
          style={styles.expandedCard}
          onPress={() => undefined}
          testID="hadith_expanded_card"
        >
          <View style={styles.expandedHeader}>
            <View style={styles.titleCol}>
              <Text style={styles.expandedCollection}>{hadith.collection}</Text>
              <Text style={styles.expandedReference}>{hadith.reference}</Text>
            </View>
            <Pressable
              onPress={onDismiss}
              style={styles.closeButton}
              testID="hadith_close_button"
              accessibilityRole="button"
              accessibilityLabel="Close full hadith"
            >
              <MaterialIcons name="close" size={22} color={Colors.solarGoldDarkInk} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.expandedScroll}
            contentContainerStyle={styles.expandedScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.fullText} testID="hadith_full_text">
              "{hadith.text}"
            </Text>
            <View style={styles.narratorBox}>
              <Text style={styles.narratorText}>Narrated by {hadith.narrator}</Text>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bannerCard: {
    width: '100%',
    backgroundColor: Colors.solarGold,
    borderRadius: 28,
    paddingLeft: 22,
    paddingRight: 16,
    paddingTop: 20,
    paddingBottom: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 6,
  },
  titleCol: {
    flex: 1,
    paddingRight: 10,
  },
  collectionTitle: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 21,
    color: Colors.solarGoldDarkInk,
  },
  referenceText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    color: Colors.solarGoldSubInk,
    marginTop: 2,
  },
  quoteCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: withAlpha(Colors.solarGoldDarkInk, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.solarGoldDarkInk,
    paddingRight: 6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tapHint: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    letterSpacing: 0.4,
    color: withAlpha(Colors.solarGoldSubInk, 0.85),
  },
  cycleButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: withAlpha(Colors.solarGoldDarkInk, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  expandedCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: 560,
    backgroundColor: Colors.solarGold,
    borderRadius: 30,
    padding: 24,
  },
  expandedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  expandedCollection: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 24,
    color: Colors.solarGoldDarkInk,
  },
  expandedReference: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    color: Colors.solarGoldSubInk,
    marginTop: 2,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: withAlpha(Colors.solarGoldDarkInk, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedScroll: {
    marginTop: 16,
  },
  expandedScrollContent: {
    gap: 16,
  },
  fullText: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 17,
    lineHeight: 27,
    color: Colors.solarGoldDarkInk,
  },
  narratorBox: {
    backgroundColor: withAlpha(Colors.solarGoldDarkInk, 0.09),
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  narratorText: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontStyle: 'italic',
    fontSize: 14,
    color: Colors.solarGoldSubInk,
  },
});
