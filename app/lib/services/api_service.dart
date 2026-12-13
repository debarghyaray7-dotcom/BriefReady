import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/models.dart';

class ApiException implements Exception {
  final String message;
  ApiException(this.message);
}

class ApiService {
  static const defaultUrl = String.fromEnvironment('API_URL', defaultValue: 'http://localhost:3001');
  final String base;
  ApiService(this.base);
  Future<bool> health() async {
    try {
      final r = await http.get(Uri.parse('$base/health')).timeout(const Duration(seconds: 5));
      return r.statusCode == 200 && jsonDecode(r.body)['status'] == 'ok';
    } catch (_) { return false; }
  }
  Future<List<J>> samples() async {
    final r = await http.get(Uri.parse('$base/samples')).timeout(const Duration(seconds: 8));
    return List<J>.from(jsonDecode(r.body)['samples']);
  }
  Future<J> analyze(String text) async {
    final r = await http.post(Uri.parse('$base/analyze'),
        headers: {'Content-Type': 'application/json'}, body: jsonEncode({'text': text}));
    J b; try { b = jsonDecode(r.body); } catch (_) { b = {}; }
    if (r.statusCode != 200) {
      throw ApiException(b['error'] ?? (r.statusCode == 429 ? 'Too many requests. Please wait a moment.' : 'Server error (${r.statusCode}).'));
    }
    return b;
  }
}
