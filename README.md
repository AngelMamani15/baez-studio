# Báez Studio

Tienda pública (web) y panel administrativo web + móvil (Flutter).

- **Web:** catálogo, carrito, marcas, subcategorías y panel `/admin` (`npm run dev`)
- **Despliegue web (Vercel):** proyecto `baez-studio` (`baez-studio.vercel.app`) con rewrites SPA y proxy de Auth en `vercel.json`
- **Admin móvil/tablet:** app Flutter en `daily_store/`
- **Datos web:** Firestore, Storage y Auth del proyecto Firebase `daily-store-e814f`, inicializados en `src/infrastructure/firebase/firebase.ts`.
- **Google Sign-In en Vercel:** recuerda agregar `baez-studio.vercel.app` (y tu dominio propio si usas uno) en Firebase Console → Authentication → Settings → Authorized domains.

## Requisitos

- Node.js 20 o superior
- Flutter 3.32 o superior (canal estable)
- Android SDK (para la app)

## Web

```bash
npm install
npm run dev
```

Build de producción:

```bash
npm run build
```

## Admin Flutter

```bash
cd daily_store
flutter pub get
flutter run
```

APK:

```bash
cd daily_store
flutter build apk --release
```

El APK queda en `daily_store/build/app/outputs/flutter-apk/app-release.apk`.

### Google Sign-In en Android

Cada computadora tiene un SHA-1 de debug distinto. Si el login con Google falla:

1. Obtén el SHA-1:

```bash
keytool -list -v -keystore %USERPROFILE%\.android\debug.keystore -alias androiddebugkey -storepass android -keypass android
```

2. En Firebase Console → app Android `pe.dailystore.admin` → agrega ese SHA-1 (y SHA-256).
3. Descarga de nuevo `google-services.json` si Firebase lo pide y reemplaza `daily_store/android/app/google-services.json`.

PIN de la POS58: **0000**. Empareja la impresora en Bluetooth del dispositivo antes de cobrar.

## Qué hay en cada carpeta

| Ruta | Contenido |
| --- | --- |
| `src/` | Tienda y admin web (Vite + React + TypeScript) |
| `daily_store/` | Admin nativo Flutter |
| `public/` | Assets estáticos de la web |
