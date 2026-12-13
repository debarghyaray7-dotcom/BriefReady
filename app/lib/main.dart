import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'firebase_options.dart';
import 'providers/app_state.dart';
import 'screens/splash_screen.dart';
import 'services/storage_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  } catch (e) {
    debugPrint('FIREBASE INIT FAILED: $e');
  }
  final st = await StorageService.create();
  runApp(ChangeNotifierProvider(create: (_) => AppState(st)..init(), child: const BriefReadyApp()));
}

class BriefReadyApp extends StatelessWidget {
  const BriefReadyApp({super.key});
  ThemeData _t(Brightness b) => ThemeData(useMaterial3: true, colorSchemeSeed: const Color(0xFF0F766E), brightness: b);
  @override
  Widget build(BuildContext c) => MaterialApp(
      title: 'BriefReady', debugShowCheckedModeBanner: false,
      theme: _t(Brightness.light), darkTheme: _t(Brightness.dark), themeMode: c.watch<AppState>().themeMode,
      home: const SplashScreen());
}
