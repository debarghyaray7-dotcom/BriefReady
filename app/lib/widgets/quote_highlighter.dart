import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/app_state.dart';

Color labelColor(String l) => l == 'confirmed' ? Colors.green : l == 'unclear' ? Colors.amber.shade800 : Colors.grey;

class QuoteHighlighter extends StatelessWidget {
  const QuoteHighlighter({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>(); final sess = s.current;
    final text = sess.analysis!['original'] as String;
    final counts = (sess.analysis!['meta']?['counts'] ?? {}) as Map;
    final f = sess.findings.where((x) => x['id'] == s.highlightId && x['start'] != null && x['quote'] != null).firstOrNull;
    final a = (f?['start'] ?? 0) as int, b = (f?['end'] ?? 0) as int;
    final ok = f != null && a >= 0 && b <= text.length && a < b;
    final col = ok ? labelColor(f['label']) : Colors.transparent;
    return ListView(padding: const EdgeInsets.all(16), children: [
      Wrap(spacing: 8, children: [for (final k in ['confirmed', 'unclear', 'missing'])
        Chip(label: Text('${k[0].toUpperCase()}${k.substring(1)}: ${counts[k] ?? 0}'), side: BorderSide(color: labelColor(k)))]),
      const SizedBox(height: 12),
      Card(child: Padding(padding: const EdgeInsets.all(16), child: SelectableText.rich(TextSpan(
        style: Theme.of(c).textTheme.bodyLarge?.copyWith(height: 1.5),
        children: ok ? [TextSpan(text: text.substring(0, a)),
          TextSpan(text: text.substring(a, b), style: TextStyle(backgroundColor: col.withOpacity(.35), fontWeight: FontWeight.bold)),
          TextSpan(text: text.substring(b))] : [TextSpan(text: text)])))),
      if (ok) Padding(padding: const EdgeInsets.only(top: 8),
          child: Text('Highlighted: ${f?['label']} — ${f?['title']}', style: const TextStyle(fontWeight: FontWeight.bold))),
      const SizedBox(height: 8),
      const Text('Tap a finding to highlight its exact quote:'),
      Wrap(spacing: 6, runSpacing: 6, children: [for (final x in sess.findings.where((x) => x['quote'] != null)) ChoiceChip(
        selected: x['id'] == s.highlightId, avatar: Icon(Icons.circle, size: 10, color: labelColor(x['label'])),
        label: Text(x['quote']), onSelected: (_) => s.highlight(x['id']))]),
    ]);
  }
}

class FindingsPanel extends StatelessWidget {
  const FindingsPanel({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>(); final sess = s.current;
    return ListView(padding: const EdgeInsets.all(16), children: [for (final l in ['confirmed', 'unclear', 'missing']) ...[
      Padding(padding: const EdgeInsets.only(top: 8, bottom: 4), child: Text(l.toUpperCase(), style: TextStyle(fontWeight: FontWeight.bold, color: labelColor(l)))),
      for (final f in sess.findings.where((x) => x['label'] == l)) Card(child: ListTile(
        onTap: f['quote'] == null ? null : () => s.highlight(f['id']),
        title: Text(f['title'] ?? ''),
        subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (f['quote'] != null) Text('“${f['quote']}”', style: const TextStyle(fontStyle: FontStyle.italic)),
          Text(f['note'] ?? ''),
          if (l == 'unclear' && (f['choices'] ?? []).isNotEmpty) Wrap(spacing: 6, children: [for (final ch in List<String>.from(f['choices']))
            ChoiceChip(label: Text(ch), selected: sess.resolved[f['id']] == ch, onSelected: (_) => s.resolve(f['id'], ch))]),
        ]))),
    ]]);
  }
}
