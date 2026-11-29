import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";

export default function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <View accessible accessibilityLabel={`${count} unread messages`} style={styles.badge}>
      <Text style={styles.label}>{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.danger,
  },
  label: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
});
