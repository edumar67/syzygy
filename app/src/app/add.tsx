import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ai, type PhotoInput } from '../ai';
import { insertGarment } from '../db';
import { persistPhoto } from '../storage/photos';
import { CATEGORIES, type GarmentTags } from '../types';

const EMPTY: GarmentTags = {
  category: 'arriba',
  description: '',
  brand: null,
  cut: null,
  colors: [],
  volume: 3,
  length: 3,
  fitNote: null,
  productUrl: null,
};

function toMediaType(mime?: string): PhotoInput['mediaType'] {
  return mime === 'image/png' || mime === 'image/webp' ? mime : 'image/jpeg';
}

export default function AddGarmentScreen() {
  const db = useSQLiteContext();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [tags, setTags] = useState<GarmentTags>(EMPTY);
  const [busy, setBusy] = useState(false);

  async function pick(source: 'camera' | 'library') {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: true };
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
    }
    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    const asset = res.assets[0];
    setPhotoUri(asset.uri);
    if (!asset.base64) return;
    setBusy(true);
    try {
      setTags(await ai.tagGarment({ base64: asset.base64, mediaType: toMediaType(asset.mimeType) }));
    } catch (e) {
      Alert.alert('No se pudo etiquetar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!photoUri) return;
    setBusy(true);
    try {
      const stored = await persistPhoto(photoUri);
      await insertGarment(db, stored, tags);
      router.back();
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const set = <K extends keyof GarmentTags>(k: K, v: GarmentTags[K]) => setTags((t) => ({ ...t, [k]: v }));
  const textOrNull = (s: string) => (s.trim() === '' ? null : s);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.photo} />
      ) : (
        <View style={styles.row}>
          <Pressable style={styles.choice} onPress={() => pick('camera')}>
            <Text>Tomar foto</Text>
          </Pressable>
          <Pressable style={styles.choice} onPress={() => pick('library')}>
            <Text>Elegir de galería</Text>
          </Pressable>
        </View>
      )}

      {busy && <ActivityIndicator style={{ margin: 12 }} />}

      {photoUri && (
        <>
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.row}>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => set('category', c)}
                style={[styles.chip, tags.category === c && styles.chipOn]}
              >
                <Text style={tags.category === c && styles.chipTextOn}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <Field label="Descripción" value={tags.description} onChange={(v) => set('description', v)} />
          <Field label="Marca" value={tags.brand ?? ''} onChange={(v) => set('brand', textOrNull(v))} />
          <Field label="Corte (baggy, slim, boxy...)" value={tags.cut ?? ''} onChange={(v) => set('cut', textOrNull(v))} />
          <Field
            label="Colores (separados por coma)"
            value={tags.colors.join(', ')}
            onChange={(v) => set('colors', v.split(',').map((s) => s.trim()).filter(Boolean))}
          />
          <Scale label="Volumen (1 ajustado, 5 holgado)" value={tags.volume} onChange={(v) => set('volume', v)} />
          <Scale label="Largo (1 corto, 5 largo)" value={tags.length} onChange={(v) => set('length', v)} />
          <Field
            label='Nota de fit (ej. "me queda larga de abajo")'
            value={tags.fitNote ?? ''}
            onChange={(v) => set('fitNote', textOrNull(v))}
          />

          <Field
            label="Link de la prenda (opcional, ej. la página de Evisu)"
            value={tags.productUrl ?? ''}
            onChange={(v) => set('productUrl', textOrNull(v))}
          />

          <Pressable style={[styles.save, busy && { opacity: 0.5 }]} disabled={busy} onPress={save}>
            <Text style={styles.saveText}>Guardar en mi closet</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput style={styles.input} value={props.value} onChangeText={props.onChange} />
    </>
  );
}

function Scale(props: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <>
      <Text style={styles.label}>{props.label}</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => props.onChange(n)}
            style={[styles.chip, props.value === n && styles.chipOn]}
          >
            <Text style={props.value === n && styles.chipTextOn}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff' },
  photo: { width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: '#eee' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flex: 1, padding: 24, borderRadius: 12, borderWidth: 1, borderColor: '#ccc', alignItems: 'center' },
  label: { marginTop: 16, marginBottom: 6, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#ccc' },
  chipOn: { backgroundColor: '#111', borderColor: '#111' },
  chipTextOn: { color: '#fff' },
  save: { marginTop: 24, padding: 16, borderRadius: 12, backgroundColor: '#111', alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
