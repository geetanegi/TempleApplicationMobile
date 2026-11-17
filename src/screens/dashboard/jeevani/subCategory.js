import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
  Pressable,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useState, useCallback, useEffect } from 'react';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import SearchInput from '../Main/SearchInput';
import { APP_TEXT } from '../../../global/theme';
import { getSubCategories } from '../../../utils/apicalls/categoryHandler';

const SubCategoryPage = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { title = 'Category', categoryId } = route.params || {};
  const [searchText, setSearchText] = useState('');
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSubCategories = useCallback(async () => {
    if (!categoryId) {
      setLoading(false);
      return;
    }
    try {
      setSubCategories(await getSubCategories(categoryId));
    } catch (e) {
      console.warn('Could not load sub categories:', e);
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    loadSubCategories();
  }, [loadSubCategories]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSubCategories();
    setRefreshing(false);
  }, [loadSubCategories]);

  const filteredList = React.useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return subCategories;
    return subCategories.filter(
      (item) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
    );
  }, [searchText, subCategories]);

  const renderItem = useCallback(
    ({ item }) => (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() =>
          navigation.navigate('SubCategoryDetail', {
            title: item.title,
            description: item.description,
          })
        }
      >
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <ChevronRight size={20} color="#D48A4A" strokeWidth={2.5} />
      </Pressable>
    ),
    [navigation]
  );

  const ListEmptyComponent = useCallback(
    () => (
      <View style={styles.emptyWrap}>
        {loading ? (
          <ActivityIndicator color="#D48A4A" />
        ) : (
          <>
            <Text style={styles.emptyText}>Nothing here yet</Text>
            <Text style={styles.emptyHint}>
              {searchText.trim()
                ? 'Try a different search term'
                : 'Sub categories will appear once they are added'}
            </Text>
          </>
        )}
      </View>
    ),
    [loading, searchText]
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Plain header - the category artwork used to sit behind this as a background image. */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={12}>
          <ChevronLeft size={26} color="#fff" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.searchSection}>
        <SearchInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder={APP_TEXT.SEARCH}
        />
      </View>

      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={ListEmptyComponent}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#D48A4A']}
            tintColor="#D48A4A"
          />
        }
      />
    </SafeAreaView>
  );
};

export default SubCategoryPage;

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

  searchSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderLeftWidth: 4,
    borderLeftColor: '#D48A4A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },

  cardPressed: {
    opacity: 0.9,
  },

  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
  },

  emptyWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },

  emptyText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#6b7280',
  },

  emptyHint: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 6,
    textAlign: 'center',
  },
});
