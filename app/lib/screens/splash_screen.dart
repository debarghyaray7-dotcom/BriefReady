import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import 'auth_screen.dart';
import 'home_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});
  @override State<SplashScreen> createState() => _S();
}
class _S extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(seconds: 2), () {
      if (!mounted) return;
      final ok = context.read<AppState>().signedIn;
      Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => ok ? const HomeScreen() : const AuthScreen()));
    });
  }
  @override
  Widget build(BuildContext c) {
    final cs = Theme.of(c).colorScheme;
    return Scaffold(body: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
      Image.asset('assets/logo.png', width: 96, height: 96,
          errorBuilder: (_, __, ___) => Icon(Icons.fact_check_rounded, size: 88, color: cs.primary)),
      const SizedBox(height: 16),
      Text('BriefReady', style: Theme.of(c).textTheme.headlineLarge?.copyWith(fontWeight: FontWeight.bold)),
      const SizedBox(height: 8),
      Text('Nothing guessed. Everything quoted.', style: TextStyle(color: cs.onSurfaceVariant)),
      const SizedBox(height: 32),
      const SizedBox(width: 28, height: 28, child: CircularProgressIndicator(strokeWidth: 2)),
    ])));
  }
}
