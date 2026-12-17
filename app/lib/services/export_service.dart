import '../models/models.dart';

String buildMarkdown(Session s) {
  final b = StringBuffer('# Project brief\n\n> Original request\n');
  for (final l in s.text.split('\n')) b.writeln('> $l');
  b.writeln('\n## Brief\n');
  for (final f in s.fields) {
    final edited = (s.edits[f['key']] ?? '').trim();
    final conf = f['status'] == 'confirmed';
    String v, src = '';
    if (edited.isNotEmpty && !(conf && edited == f['value'])) { v = edited; src = ' _(edited by you)_'; }
    else if (conf) { v = f['value']; src = ' _(quoted from client)_'; }
    else { v = 'To be confirmed'; }
    final open = (f['open'] as List? ?? []);
    final note = v == 'To be confirmed' && open.isNotEmpty ? ' (unclear: ${open.map((o) => '"$o"').join(', ')})' : '';
    b.writeln('- **${f['label']}:** $v$src$note');
  }
  b.writeln('\n## Resolved by you\n');
  if (s.resolved.isEmpty) b.writeln('- Nothing resolved yet');
  for (final e in s.resolved.entries) {
    final f = s.findings.where((x) => x['id'] == e.key).firstOrNull;
    final q = s.questions.where((x) => x['id'] == e.key).firstOrNull;
    final about = f != null ? 'about "${f['quote']}"' : (q != null ? '— ${q['text']}' : '');
    b.writeln('- ${e.value} $about _(chosen by you)_');
  }
  b.writeln('\n## Checklist\n');
  for (var i = 0; i < s.checklist.length; i++) b.writeln('- [ ] ${s.edits['c$i'] ?? s.checklist[i]['text']}');
  b.writeln('\n## Questions still open\n');
  for (final q in s.questions.where((x) => !s.resolved.containsKey(x['id']))) b.writeln('- [${q['priority']}] ${q['text']}');
  return b.toString();
}