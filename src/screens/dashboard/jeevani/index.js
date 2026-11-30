import {
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import React, {useMemo, useState, useCallback, useEffect} from 'react';
import st from '../../../global/styles';
import SearchInput from '../Main/SearchInput';
import {getCategories, getMemoryCategories, readCachedCategories} from '../../../utils/apicalls/categoryHandler';

const JevaaniScreen = ({navigation}) => {
  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState(() => getMemoryCategories() || []);
  const [loading, setLoading] = useState(() => !(getMemoryCategories() || []).length);

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await getCategories());
    } catch (e) {
      console.warn('Could not load categories:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = getMemoryCategories() || await readCachedCategories();
      if (!cancelled && cached?.length) {
        setCategories(cached);
        setLoading(false);
      }
      if (!cancelled) {
        await loadCategories();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadCategories]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setSearchText('');
    await loadCategories();
    setRefreshing(false);
  }, [loadCategories]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(item => (item.title || '').toLowerCase().includes(q));
  }, [searchText, categories]);

  const handlePress = useCallback(item => {
    navigation.navigate('SubCategoryPage', {...item});
  }, [navigation]);

  const renderItem = useCallback(({item}) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => handlePress(item)}>
      {item.localImage || item.imageUri ? (
        <View style={styles.cardImage}>
          {item.localImage ? (
            <Image source={item.localImage} style={styles.cardImageFill} />
          ) : (
            <View style={[styles.cardImageFill, styles.cardImageFallback]} />
          )}
          {item.imageUri ? (
            <Image
              source={{uri: item.imageUri}}
              style={styles.cardImageFill}
              fadeDuration={0}
            />
          ) : null}
        </View>
      ) : (
        <View style={[styles.cardImage, styles.cardImageFallback]} />
      )}

      {/* Floating pill title */}
      <View style={styles.titlePill}>
        <Text style={styles.titleText}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  ), [handlePress]);

  return (
    <SafeAreaView style={[st.flex, styles.container]}>
      {/* Search bar */}
      <View style={styles.searchWrap}>
        <SearchInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search"
        />
      </View>

      {/* Grid */}
      <FlatList
        data={filteredItems}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.gridContainer}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#D48A4A']}
            tintColor="#D48A4A"
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyWrap}>
            {loading ? (
              <ActivityIndicator color="#D48A4A" />
            ) : (
              <Text style={styles.emptyText}>No Data found</Text>
            )}
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default JevaaniScreen;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
  },

  /* Search */
  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },

  /* Grid */
  gridContainer: {
    paddingHorizontal: 12,
    paddingBottom: 90,
  },

  card: {
    flex: 1,
    margin: 8,
    height: 190,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#fff',

    // iOS shadow
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 6},

    // Android shadow
    elevation: 6,
  },

  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EADBC8',
  },
  cardImageFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  /* Shown while a category has no artwork on the server yet. */
  cardImageFallback: {
    backgroundColor: '#EADBC8',
  },

  /* Floating label pill */
  titlePill: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    paddingHorizontal: 42,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#D99A63', // warm Figma-like
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  titleText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  emptyWrap: {
    paddingTop: 30,
    alignItems: 'center',
  },
  emptyText: {
    opacity: 0.6,
  },
});
