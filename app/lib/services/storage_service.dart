import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';
import 'api_service.dart';

class StorageService {
  String get theme => p.getString('theme') ?? 'system';
  set theme(String v) => p.setString('theme', v);
  final SharedPreferences p;
  StorageService(this.p);
  static Future<StorageService> create() async => StorageService(await SharedPreferences.getInstance());
  String get apiUrl => p.getString('api') ?? ApiService.defaultUrl;
  set apiUrl(String v) => p.setString('api', v);
  bool get guest => p.getBool('guest') ?? false;
  set guest(bool v) => p.setBool('guest', v);
  List<Session> loadSessions() {
    try { return (jsonDecode(p.getString('sessions') ?? '[]') as List).map((e) => Session.fromJson(e)).toList(); }
    catch (_) { return []; }
  }
  void saveSessions(List<Session> s) => p.setString('sessions', jsonEncode(s.map((e) => e.toJson()).toList()));
}
