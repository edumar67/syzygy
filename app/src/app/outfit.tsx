import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ai } from '../ai';
import { listGarments, saveOutfit, setOutfitFeedback } from '../db';
import type { Feedback, Garment, OutfitSuggestion } from '../types';

interface ShownOutfit extends OutfitSuggestion {
  outfitId: number;
  feedback: Feedback | null;
}

export default function OutfitScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [closet, setCloset] = useState<Garment[]>([]);
  const [outfits, setOutfits] = useState<ShownOutfit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const protagonist = closet.find((g) => g.id === Number(id));

  async function generate(all: Garment[]) {
    const p = all.find((g) => g.id === Number(id));
    if (!p) return;
    setLoading(true);
    setError(null);
    try {
      const suggestions = await ai.suggestOutfits(p, all, 3);
      const shown: ShownOutfit[] = [];
      for (const s of suggestions) {
        shown.push({ ...s, outfitId: await saveOutfit(db, p.id, s), feedback: null });
      }
      setOutfits(shown);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    listGarments(db).then((all) => {
      setCloset(all);
      generate(all);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  async function rate(o: ShownOutfit, f: Feedback) {
    await setOutfitFeedback(db, o.outfitId, f);
    setOutfits((list) => list.map((x) => (x.outfitId === o.outfitId ? { ...x, feedback: f } : x)));
  }

  const byId = new Map(closet.map((g) => [g.id, g]));

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {protagonist && (
        <Text style={styles.title}>
          Protagonista: {protagonist.brand ? `${protagonist.brand} · ` : ''}
          {protagonist.description || protagonist.category}
        </Text>
      )}
      {loading && <ActivityIndicator style={{ margin: 24 }} />}
      {error && <Text style={styles.error}>{error}</Text>}

      {outfits.map((o, i) => (
        <View key={o.outfitId} style={styles.card}>
          <Text style={styles.cardTitle}>Opción {i + 1}</Text>
          <ScrollView horizontal>
            {o.garmentIds.map((gid) => {
              const g = byId.get(gid);
              return g ? <Image key={gid} source={{ uri: g.photoUri }} style={styles.thumb} /> : null;
            })}
          </ScrollView>
          <Text style={styles.why}>{o.why}</Text>
          <View style={styles.row}>
            <Pressable style={[styles.vote, o.feedback === 'up' && styles.voteOn]} onPress={() => rate(o, 'up')}>
              <Text>👍</Text>
            </Pressable>
            <Pressable style={[styles.vote, o.feedback === 'down' && styles.voteOn]} onPress={() => rate(o, 'down')}>
              <Text>👎</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {!loading && protagonist && (
        <Pressable style={styles.again} onPress={() => generate(closet)}>
          <Text style={styles.againText}>Otras opciones</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  error: { color: '#b00', marginVertical: 12 },
  card: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 12, marginBottom: 16 },
  cardTitle: { fontWeight: '600', marginBottom: 8 },
  thumb: { width: 96, height: 128, borderRadius: 8, marginRight: 8, backgroundColor: '#eee' },
  why: { marginTop: 8, color: '#333' },
  row: { flexDirection: 'row', gap: 12, marginTop: 8 },
  vote: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: '#ccc' },
  voteOn: { backgroundColor: '#e7f1fb', borderColor: '#5b8def' },
  again: { padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#111', alignItems: 'center' },
  againText: { fontWeight: '600' },
});
