import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  onFilterPress?: () => void;
  autoFocus?: boolean;
  editable?: boolean;
  onPress?: () => void;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Search products...",
  onSubmit,
  onFilterPress,
  autoFocus,
  editable = true,
  onPress,
}: Props) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.input, borderColor: colors.border }]}>
      <Ionicons name="search-outline" size={20} color={colors.mutedForeground} style={styles.icon} />
      <Pressable style={styles.inputWrap} onPress={onPress}>
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          autoFocus={autoFocus}
          editable={editable}
        />
      </Pressable>
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText("")} style={styles.clearBtn}>
          <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
        </Pressable>
      )}
      {onFilterPress && (
        <Pressable onPress={onFilterPress} style={[styles.filterBtn, { borderColor: colors.border }]}>
          <Ionicons name="options-outline" size={20} color={colors.foreground} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
  },
  icon: { marginRight: 8 },
  inputWrap: { flex: 1 },
  input: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    height: "100%",
  },
  clearBtn: { marginLeft: 6 },
  filterBtn: {
    marginLeft: 8,
    paddingLeft: 8,
    borderLeftWidth: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
});
