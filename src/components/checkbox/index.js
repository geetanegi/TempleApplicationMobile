import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../global/theme';

const AppCheckbox = ({ isChecked, onClick, accessibilityLabel }) => {
  return (
    <Pressable
      onPress={onClick}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!isChecked }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={styles.hit}
    >
      <View style={[styles.box, isChecked && styles.boxChecked]}>
        {isChecked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
    </Pressable>
  );
};

export default AppCheckbox;

const styles = StyleSheet.create({
  hit: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: colors.PRIMARY_BLUE_TEXT,
    backgroundColor: colors.PRIMARY_BLUE_TEXT,
  },
  tick: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
    marginTop: -1,
  },
});
