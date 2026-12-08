import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DB_NAME, migrate } from '../db';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrate}>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Mi closet' }} />
        <Stack.Screen name="add" options={{ title: 'Subir prenda', presentation: 'modal' }} />
        <Stack.Screen name="outfit" options={{ title: 'Outfits' }} />
      </Stack>
    </SQLiteProvider>
  );
}
