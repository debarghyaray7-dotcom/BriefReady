import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';

class AuthService {
  static User? get user { try { return FirebaseAuth.instance.currentUser; } catch (_) { return null; } }
  static Future<void> google() async {
    final a = FirebaseAuth.instance;
    if (kIsWeb) { await a.signInWithPopup(GoogleAuthProvider()); return; }
    final g = await GoogleSignIn().signIn();
    if (g == null) return;
    final t = await g.authentication;
    await a.signInWithCredential(GoogleAuthProvider.credential(accessToken: t.accessToken, idToken: t.idToken));
  }
  static Future<void> email(String e, String p, bool signUp) async {
    final a = FirebaseAuth.instance;
    signUp ? await a.createUserWithEmailAndPassword(email: e, password: p) : await a.signInWithEmailAndPassword(email: e, password: p);
  }
  static Future<void> signOut() async {
    try { await FirebaseAuth.instance.signOut(); await GoogleSignIn().signOut(); } catch (_) {}
  }
}
