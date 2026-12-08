import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ai } from '../ai';
import { listGarments } from '../db';
import type { Garment } from '../types';

export default function ClosetScreen() {
  const db = useSQLiteContext();
  const [garments, setGarments] = useState<Garment[]>([]);

  useFocusEffect(
    useCallback(() => {
      listGarments(db).then(setGarments);
    }, [db]),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Toca una prenda para usarla de protagonista. IA: {ai.name}
      </Text>
      <FlatList
        data={garments}
        keyExtractor={(g) => String(g.id)}
        numColumns={3}
        contentContainerStyle={styles.grid}
        ListEmptyComponent={<Text style={styles.empty}>Tu closet está vacío. Sube tu primera prenda.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.cell}
            onPress={() => router.push({ pathname: '/outfit', params: { id: String(item.id) } })}
          >
            <Image source={{ uri: item.photoUri }} style={styles.photo} />
            <Text numberOfLines={1} style={styles.label}>
              {item.brand ?? item.category}
            </Text>
          </Pressable>
        )}
      />
      <Pressable style={styles.button} onPress={() => router.push('/add')}>
        <Text style={styles.buttonText}>+ Subir prenda</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  hint: { padding: 12, color: '#666' },
  grid: { paddingHorizontal: 6 },
  empty: { textAlign: 'center', marginTop: 48, color: '#999' },
  cell: { flex: 1 / 3, padding: 6 },
  photo: { aspectRatio: 3 / 4, borderRadius: 8, backgroundColor: '#eee' },
  label: { marginTop: 4, fontSize: 12 },
  button: { margin: 16, padding: 16, borderRadius: 12, backgroundColor: '#111', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
