import 'dart:async';
import 'package:flutter/material.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/storage_service.dart';

class AppState extends ChangeNotifier {
  void setTheme(ThemeMode m) { themeMode = m; store.theme = m.name; notifyListeners(); }
  final StorageService store;
  late ApiService api;
  AppState(this.store) { api = ApiService(store.apiUrl); }
  bool online = false, loading = false, guest = false;
  ThemeMode themeMode = ThemeMode.system;
  String? error, highlightId;
  List<Session> sessions = [];
  List<J> samples = [];
  Session current = Session(id: 'new');
  Timer? _t;

  bool get signedIn => AuthService.user != null || store.guest;
  String get displayName => AuthService.user?.displayName ?? AuthService.user?.email ?? 'Guest User';
  bool get isGuest => AuthService.user == null;

  void init() {
    themeMode = ThemeMode.values.firstWhere((m) => m.name == store.theme, orElse: () => ThemeMode.system);
    sessions = store.loadSessions();
    checkHealth(); loadSamples();
    _t = Timer.periodic(const Duration(seconds: 15), (_) => checkHealth());
  }
  Future<void> checkHealth() async { online = await api.health(); notifyListeners(); }
  Future<void> loadSamples() async { try { samples = await api.samples(); notifyListeners(); } catch (_) {} }
  void setApiUrl(String u) { store.apiUrl = u; api = ApiService(u); checkHealth(); loadSamples(); }
  void continueAsGuest() { store.guest = true; notifyListeners(); }
  Future<void> signOut() async { store.guest = false; await AuthService.signOut(); newBrief(); notifyListeners(); }

  void newBrief() { current = Session(id: 'new'); highlightId = null; error = null; notifyListeners(); }
  void open(Session s) { current = s; highlightId = null; notifyListeners(); }
  void rename(Session s, String t) { s.title = t; _save(); notifyListeners(); }
  void delete(Session s) { sessions.remove(s); if (current == s) current = Session(id: 'new'); _save(); notifyListeners(); }
  void highlight(String? id) { highlightId = id; notifyListeners(); }
  void edit(String key, String v) { current.edits[key] = v; _save(); }
  void resolve(String id, String choice) { current.resolved[id] = choice; _save(); notifyListeners(); }
  void clearError() { error = null; notifyListeners(); }
  void _save() => store.saveSessions(sessions);

  Future<void> analyze(String text) async {
    loading = true; error = null; notifyListeners();
    try {
      final a = await api.analyze(text.trim());
      final line = text.trim().split('\n').first;
      current = Session(id: DateTime.now().millisecondsSinceEpoch.toString(),
          title: line.length > 40 ? '${line.substring(0, 40)}…' : line, text: text.trim(), analysis: a);
      sessions.insert(0, current); _save();
    } on ApiException catch (e) { error = e.message; }
    catch (_) { error = 'Cannot reach the server. If it was idle it may take up to a minute to wake up. Tap Retry.'; }
    loading = false; notifyListeners();
  }
  @override void dispose() { _t?.cancel(); super.dispose(); }
}
