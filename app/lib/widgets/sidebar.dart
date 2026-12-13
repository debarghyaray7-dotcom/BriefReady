import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../screens/auth_screen.dart';

class Sidebar extends StatelessWidget {
  const Sidebar({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>();
    return Container(width: 280, color: Theme.of(c).colorScheme.surfaceContainerLow, child: SafeArea(child: Column(children: [
      ListTile(
        leading: CircleAvatar(child: Text(s.displayName.characters.first.toUpperCase())),
        title: Text(s.displayName, overflow: TextOverflow.ellipsis),
        subtitle: Text(s.isGuest ? 'Saved locally' : 'Signed in'),
        onTap: () => _profile(c, s)),
      Padding(padding: const EdgeInsets.all(12), child: FilledButton.icon(
        onPressed: () { s.newBrief(); if (Scaffold.of(c).isDrawerOpen) Navigator.pop(c); },
        icon: const Icon(Icons.add), label: const Text('New Brief'))),
      Expanded(child: ListView(children: [for (final x in s.sessions) ListTile(
        dense: true, selected: x == s.current, title: Text(x.title, maxLines: 1, overflow: TextOverflow.ellipsis),
        onTap: () { s.open(x); if (Scaffold.of(c).isDrawerOpen) Navigator.pop(c); },
        trailing: PopupMenuButton<String>(onSelected: (v) async {
          if (v == 'd') s.delete(x);
          else { final t = TextEditingController(text: x.title);
            final r = await showDialog<String>(context: c, builder: (_) => AlertDialog(title: const Text('Rename'),
              content: TextField(controller: t, autofocus: true),
              actions: [TextButton(onPressed: () => Navigator.pop(c, t.text), child: const Text('Save'))]));
            if (r != null && r.trim().isNotEmpty) s.rename(x, r.trim()); }
        }, itemBuilder: (_) => const [PopupMenuItem(value: 'r', child: Text('Rename')), PopupMenuItem(value: 'd', child: Text('Delete'))]),
      )])),
    ])));
  }

  void _profile(BuildContext c, AppState s) {
    final u = TextEditingController(text: s.store.apiUrl);
    showDialog(context: c, builder: (d) => AlertDialog(
      title: const Text('Profile & settings'),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        Text(s.displayName), const SizedBox(height: 12),
        TextField(controller: u, decoration: const InputDecoration(labelText: 'API Base URL', border: OutlineInputBorder())),
      ]),
      actions: [
        TextButton(onPressed: () async {
          await s.signOut();
          if (c.mounted) Navigator.of(c).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const AuthScreen()), (_) => false);
        }, child: Text(s.isGuest ? 'Sign in' : 'Sign out')),
        FilledButton(onPressed: () { s.setApiUrl(u.text.trim()); Navigator.pop(d); }, child: const Text('Save')),
      ]));
  }
}
