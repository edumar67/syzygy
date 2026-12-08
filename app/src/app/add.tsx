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
import { CATEGORIES, PHOTO_KINDS, type GarmentPhoto, type GarmentTags, type PhotoKind } from '../types';

const EMPTY: GarmentTags = {
  category: 'arriba',
  description: '',
  brand: null,
  cut: null,
  size: null,
  material: null,
  colors: [],
  volume: 3,
  length: 3,
  fitNote: null,
  productUrl: null,
};

function toMediaType(mime?: string): PhotoInput['mediaType'] {
  return mime === 'image/png' || mime === 'image/webp' ? mime : 'image/jpeg';
}

const SLOT_LABEL: Record<PhotoKind, string> = {
  frente: 'Frente (obligatoria)',
  atras: 'Atrás (opcional)',
  etiqueta: 'Etiqueta (opcional)',
};

interface PickedPhoto {
  uri: string;
  input: PhotoInput;
}

export default function AddGarmentScreen() {
  const db = useSQLiteContext();
  const [photos, setPhotos] = useState<Partial<Record<PhotoKind, PickedPhoto>>>({});
  const [tags, setTags] = useState<GarmentTags>(EMPTY);
  const [analyzed, setAnalyzed] = useState(false);
  const [busy, setBusy] = useState(false);

  function pick(kind: PhotoKind) {
    Alert.alert(SLOT_LABEL[kind], undefined, [
      { text: 'Tomar foto', onPress: () => pickFrom(kind, 'camera') },
      { text: 'Elegir de galería', onPress: () => pickFrom(kind, 'library') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function pickFrom(kind: PhotoKind, source: 'camera' | 'library') {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: true };
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
    }
    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0].base64) return;
    const asset = res.assets[0];
    setPhotos((ps) => ({
      ...ps,
      [kind]: { uri: asset.uri, input: { kind, base64: asset.base64!, mediaType: toMediaType(asset.mimeType) } },
    }));
  }

  async function analyze() {
    const inputs = PHOTO_KINDS.flatMap((k) => (photos[k] ? [photos[k]!.input] : []));
    setBusy(true);
    try {
      const proposed = await ai.tagGarment(inputs);
      // Lo que tú ya escribiste (nota de fit, link) no se pisa.
      setTags((t) => ({ ...proposed, fitNote: t.fitNote, productUrl: t.productUrl }));
    } catch (e) {
      Alert.alert('No se pudo etiquetar', e instanceof Error ? e.message : String(e));
    } finally {
      setAnalyzed(true);
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      const stored: GarmentPhoto[] = [];
      for (const k of PHOTO_KINDS) {
        const ph = photos[k];
        if (ph) stored.push({ kind: k, uri: await persistPhoto(ph.uri) });
      }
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
      <Text style={styles.tip}>
        Prenda sola, extendida o colgada, fondo liso y buena luz. La foto de la etiqueta ayuda a leer marca, talla y
        material.
      </Text>
      <View style={styles.slots}>
        {PHOTO_KINDS.map((k) => (
          <Pressable key={k} style={styles.slot} onPress={() => pick(k)}>
            {photos[k] ? (
              <Image source={{ uri: photos[k]!.uri }} style={styles.slotPhoto} />
            ) : (
              <Text style={styles.slotText}>+</Text>
            )}
            <Text style={styles.slotLabel}>{SLOT_LABEL[k]}</Text>
          </Pressable>
        ))}
      </View>

      {photos.frente && (
        <Pressable style={[styles.analyze, busy && { opacity: 0.5 }]} disabled={busy} onPress={analyze}>
          <Text style={styles.analyzeText}>{analyzed ? 'Volver a analizar fotos' : 'Analizar fotos con IA'}</Text>
        </Pressable>
      )}

      {busy && <ActivityIndicator style={{ margin: 12 }} />}

      {photos.frente && analyzed && (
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
          <Field label="Talla" value={tags.size ?? ''} onChange={(v) => set('size', textOrNull(v))} />
          <Field label="Material" value={tags.material ?? ''} onChange={(v) => set('material', textOrNull(v))} />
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
  tip: { color: '#666', marginBottom: 12 },
  slots: { flexDirection: 'row', gap: 8 },
  slot: { flex: 1, alignItems: 'center' },
  slotPhoto: { width: '100%', aspectRatio: 3 / 4, borderRadius: 8, backgroundColor: '#eee' },
  slotText: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    borderStyle: 'dashed',
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 120,
    fontSize: 28,
    color: '#999',
  },
  slotLabel: { marginTop: 4, fontSize: 11, color: '#666', textAlign: 'center' },
  analyze: { marginTop: 16, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#111', alignItems: 'center' },
  analyzeText: { fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { marginTop: 16, marginBottom: 6, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#ccc' },
  chipOn: { backgroundColor: '#111', borderColor: '#111' },
  chipTextOn: { color: '#fff' },
  save: { marginTop: 24, padding: 16, borderRadius: 12, backgroundColor: '#111', alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
