import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import React from 'react';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';

/**
 * Opened from the sub category list. The list only carries titles, so this screen is where the
 * description actually gets read - centred, with matching left/right gutters.
 */
const SubCategoryDetail = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { title = '', description = '' } = route.params || {};

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={12}>
          <ChevronLeft size={26} color="#fff" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : (
          <Text style={styles.empty}>No description added yet.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default SubCategoryDetail;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F6F3',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#D48A4A',
  },

  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    // Equal gutters either side, so the text block sits centred in the screen.
    paddingHorizontal: 28,
    paddingVertical: 32,
  },

  description: {
    fontSize: 17,
    lineHeight: 28,
    color: '#374151',
    textAlign: 'center',
  },

  empty: {
    fontSize: 15,
    color: '#9ca3af',
    textAlign: 'center',
  },
});
