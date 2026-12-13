typedef J = Map<String, dynamic>;

class Session {
  String id, title, text;
  J? analysis;
  Map<String, String> edits, resolved; // edits: field key / "c<i>" -> text; resolved: finding/question id -> choice
  Session({required this.id, this.title = 'New brief', this.text = '', this.analysis, Map<String, String>? edits, Map<String, String>? resolved})
      : edits = edits ?? {}, resolved = resolved ?? {};
  J toJson() => {'id': id, 'title': title, 'text': text, 'analysis': analysis, 'edits': edits, 'resolved': resolved};
  factory Session.fromJson(J j) => Session(id: j['id'], title: j['title'], text: j['text'], analysis: j['analysis'],
      edits: Map<String, String>.from(j['edits'] ?? {}), resolved: Map<String, String>.from(j['resolved'] ?? {}));
  List<J> get findings => List<J>.from(analysis?['findings'] ?? []);
  List<J> get fields => List<J>.from(analysis?['brief']?['fields'] ?? []);
  List<J> get checklist => List<J>.from(analysis?['brief']?['checklist'] ?? []);
  List<J> get questions => List<J>.from(analysis?['questions'] ?? []);
}
