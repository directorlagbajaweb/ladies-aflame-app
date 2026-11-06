import { StyleSheet, Text, View } from 'react-native';

// Temporary placeholder until the five-tab shell (build step 4) replaces it.
export default function HomePlaceholder() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ladies Aflame</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#09090A',
  },
  title: {
    color: '#F4F4F6',
    fontSize: 22,
    fontWeight: '800',
  },
});
