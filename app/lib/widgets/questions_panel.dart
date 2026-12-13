import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';

class QuestionsPanel extends StatelessWidget {
  const QuestionsPanel({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>(); final sess = s.current; final a = sess.analysis!;
    void copy(String t, String m) { Clipboard.setData(ClipboardData(text: t)); ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(m))); }
    Color pc(String p) => p == 'High' ? Colors.red : p == 'Medium' ? Colors.orange : Colors.blueGrey;
    return ListView(padding: const EdgeInsets.all(16), children: [
      Wrap(spacing: 8, children: [
        FilledButton.icon(onPressed: () => copy(a['clientMessage'] ?? '', 'Client message copied'), icon: const Icon(Icons.copy), label: const Text('Copy Client Message')),
        OutlinedButton.icon(onPressed: () => copy(a['brief']['markdown'] ?? '', 'Markdown copied — paste into a .md file or print to PDF'), icon: const Icon(Icons.download), label: const Text('Export Markdown')),
      ]),
      const SizedBox(height: 12),
      for (final p in ['High', 'Medium', 'Low']) for (final q in sess.questions.where((x) => x['priority'] == p)) Card(child: ListTile(
        leading: Chip(label: Text(p, style: const TextStyle(color: Colors.white, fontSize: 11)), backgroundColor: pc(p)),
        title: Text(q['text']), subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(q['reason'] ?? ''),
          if ((q['choices'] ?? []).isNotEmpty) Wrap(spacing: 6, children: [for (final ch in List<String>.from(q['choices']))
            ChoiceChip(label: Text(ch), selected: sess.resolved[q['id']] == ch, onSelected: (_) => s.resolve(q['id'], ch))]),
        ]))),
    ]);
  }
}
