import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';

class BriefEditorPanel extends StatelessWidget {
  const BriefEditorPanel({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>(); final sess = s.current;
    Widget badge(bool ok, String t) { final col = ok ? Colors.green : Colors.amber.shade800;
      return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        decoration: BoxDecoration(color: col.withOpacity(.15), borderRadius: BorderRadius.circular(8), border: Border.all(color: col)),
        child: Text(t, style: TextStyle(fontSize: 11, color: col))); }
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Draft brief', style: Theme.of(c).textTheme.titleLarge),
      for (final f in sess.fields) Padding(padding: const EdgeInsets.only(top: 12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [Text(f['label'], style: const TextStyle(fontWeight: FontWeight.bold)), const SizedBox(width: 8),
          badge(f['status'] == 'confirmed', f['status'] == 'confirmed' ? 'Confirmed' : 'To be confirmed')]),
        const SizedBox(height: 4),
        TextFormField(
          key: ValueKey('${sess.id}-${f['key']}'), maxLines: null,
          initialValue: sess.edits[f['key']] ?? (f['status'] == 'confirmed' ? f['value'] : ''),
          decoration: InputDecoration(border: const OutlineInputBorder(), hintText: 'To be confirmed',
            filled: f['status'] != 'confirmed', fillColor: Colors.amber.withOpacity(.08)),
          onChanged: (v) => s.edit(f['key'], v)),
        if ((f['sources'] ?? []).isNotEmpty) Wrap(spacing: 6, children: [for (final src in f['sources'])
          ActionChip(label: Text('“${src['quote']}”', style: const TextStyle(fontSize: 11)), onPressed: () => s.highlight(src['findingId']))]),
      ])),
      const Divider(height: 32),
      Text('Checklist', style: Theme.of(c).textTheme.titleMedium),
      for (var i = 0; i < sess.checklist.length; i++) Padding(padding: const EdgeInsets.only(top: 8), child: TextFormField(
        key: ValueKey('${sess.id}-c$i'), initialValue: sess.edits['c$i'] ?? sess.checklist[i]['text'], maxLines: null,
        decoration: InputDecoration(border: const OutlineInputBorder(), isDense: true,
          prefixIcon: Icon(sess.checklist[i]['status'] == 'confirmed' ? Icons.check_circle : Icons.help_outline,
            color: sess.checklist[i]['status'] == 'confirmed' ? Colors.green : Colors.amber.shade800)),
        onChanged: (v) => s.edit('c$i', v))),
      if (sess.resolved.isNotEmpty) ...[const Divider(height: 32), Text('Resolved by you', style: Theme.of(c).textTheme.titleMedium),
        for (final e in sess.resolved.entries) ListTile(dense: true, leading: const Icon(Icons.check, color: Colors.green), title: Text(e.value))],
    ]);
  }
}
