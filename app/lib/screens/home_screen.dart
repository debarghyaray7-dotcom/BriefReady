import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../widgets/brief_editor_panel.dart';
import '../widgets/questions_panel.dart';
import '../widgets/quote_highlighter.dart';
import '../widgets/server_status_badge.dart';
import '../widgets/sidebar.dart';
import '../widgets/theme_toggle.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override State<HomeScreen> createState() => _H();
}
class _H extends State<HomeScreen> {
  bool open = true;
  final ctl = TextEditingController();
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>(); final wide = MediaQuery.of(c).size.width >= 800;
    final body = Column(children: [
      if (s.error != null) MaterialBanner(content: Text(s.error!), backgroundColor: Theme.of(c).colorScheme.errorContainer,
        actions: [
          TextButton(onPressed: () { s.clearError(); if (ctl.text.trim().isNotEmpty) s.analyze(ctl.text); }, child: const Text('Retry')),
          TextButton(onPressed: s.clearError, child: const Text('Dismiss')),
        ],
      ),
      Expanded(child: s.current.analysis == null ? _welcome(c, s) : _results(c)),
    ]);
    return Scaffold(
      drawer: wide ? null : const Drawer(child: Sidebar()),
      appBar: AppBar(
        leading: wide ? IconButton(icon: const Icon(Icons.menu), onPressed: () => setState(() => open = !open)) : null,
        title: const Text('BriefReady'), actions: const [ThemeToggle(), ServerStatusBadge()]),
      body: wide ? Row(children: [if (open) const Sidebar(), Expanded(child: body)]) : body);
  }
  Widget _welcome(BuildContext c, AppState s) => Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 720),
    child: ListView(shrinkWrap: true, padding: const EdgeInsets.all(24), children: [
      Text('Paste a client request', textAlign: TextAlign.center, style: Theme.of(c).textTheme.headlineSmall),
      const SizedBox(height: 16),
      TextField(controller: ctl, maxLines: 10, minLines: 6, maxLength: 5000, onChanged: (_) => setState(() {}),
        decoration: const InputDecoration(border: OutlineInputBorder(), hintText: 'Paste the client’s message here…')),
      Row(children: [
        PopupMenuButton<String>(onSelected: (t) => setState(() => ctl.text = t),
          itemBuilder: (_) => [for (final x in s.samples) PopupMenuItem(value: x['text'] as String, child: Text(x['title']))],
          child: const Chip(avatar: Icon(Icons.science_outlined, size: 18), label: Text('Load Sample'))),
        const Spacer(),
        FilledButton.icon(onPressed: s.loading || ctl.text.trim().isEmpty ? null : () => s.analyze(ctl.text),
          icon: s.loading ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.search),
          label: const Text('Analyze Request')),
      ]),
      if (s.loading) const Padding(padding: EdgeInsets.only(top: 12), child: Text('Analyzing… the free server can take up to a minute to wake up.', textAlign: TextAlign.center)),
    ])));
  Widget _results(BuildContext c) => LayoutBuilder(
    builder: (c, box) => box.maxWidth >= 800
        ? Row(children: const [
      Expanded(flex: 5, child: QuoteHighlighter()),
      VerticalDivider(width: 1),
      Expanded(flex: 6, child: _RightTabs()),
    ])
        : DefaultTabController(
        length: 4,
        child: Column(children: const [
          TabBar(isScrollable: true, tabs: [Tab(text: 'Request'), Tab(text: 'Findings'), Tab(text: 'Brief'), Tab(text: 'Questions')]),
          Expanded(child: TabBarView(children: [QuoteHighlighter(), FindingsPanel(), BriefEditorPanel(), QuestionsPanel()])),
        ])),
  );
}
class _RightTabs extends StatelessWidget {
  const _RightTabs();
  @override
  Widget build(BuildContext c) => DefaultTabController(
      length: 3,
      child: Column(children: const [
        TabBar(tabs: [Tab(text: 'Findings'), Tab(text: 'Brief'), Tab(text: 'Questions')]),
        Expanded(child: TabBarView(children: [FindingsPanel(), BriefEditorPanel(), QuestionsPanel()])),
      ]));
}