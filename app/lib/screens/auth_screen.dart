import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../services/auth_service.dart';
import 'home_screen.dart';
import '../widgets/theme_toggle.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override State<AuthScreen> createState() => _A();
}
class _A extends State<AuthScreen> {
  final e = TextEditingController(), p = TextEditingController();
  bool signUp = false, busy = false;
  void _go() => Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const HomeScreen()));
  Future<void> _run(Future<void> Function() f) async {
    setState(() => busy = true);
    try { await f(); if (AuthService.user != null && mounted) _go(); }
    catch (x) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Sign-in failed: ${x.toString().split('] ').last}'))); }
    if (mounted) setState(() => busy = false);
  }
  @override
  Widget build(BuildContext c) => Scaffold(appBar: AppBar(backgroundColor: Colors.transparent, actions: const [ThemeToggle()]), body: Center(child: ConstrainedBox(
    constraints: const BoxConstraints(maxWidth: 400),
    child: ListView(shrinkWrap: true, padding: const EdgeInsets.all(24), children: [
      Icon(Icons.fact_check_rounded, size: 64, color: Theme.of(c).colorScheme.primary),
      const SizedBox(height: 8),
      Text('Welcome to BriefReady', textAlign: TextAlign.center, style: Theme.of(c).textTheme.headlineSmall),
      const SizedBox(height: 24),
      OutlinedButton.icon(onPressed: busy ? null : () => _run(AuthService.google), icon: const Icon(Icons.g_mobiledata, size: 28), label: const Text('Continue with Google')),
      const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: Divider()),
      TextField(controller: e, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email', border: OutlineInputBorder())),
      const SizedBox(height: 12),
      TextField(controller: p, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
      const SizedBox(height: 12),
      FilledButton(onPressed: busy ? null : () => _run(() => AuthService.email(e.text.trim(), p.text, signUp)), child: Text(signUp ? 'Sign Up' : 'Log In')),
      TextButton(onPressed: () => setState(() => signUp = !signUp), child: Text(signUp ? 'Have an account? Log in' : 'New here? Sign up')),
      const SizedBox(height: 8),
      TextButton(onPressed: () { c.read<AppState>().continueAsGuest(); _go(); }, child: const Text('Continue as Guest')),
      Text('Guest drafts are saved locally in this browser only.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Theme.of(c).colorScheme.onSurfaceVariant)),
    ]),
  )));
}
