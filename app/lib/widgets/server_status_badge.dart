import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';

class ServerStatusBadge extends StatelessWidget {
  const ServerStatusBadge({super.key});
  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>();
    final col = s.online ? Colors.green : Colors.red;
    return Semantics(
      button: true,
      excludeSemantics: true,
      label: s.online ? 'Server online' : 'Server offline. Double tap to retry',
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: s.checkHealth,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          margin: const EdgeInsets.only(right: 12),
          decoration: BoxDecoration(color: col.withOpacity(.12), borderRadius: BorderRadius.circular(20)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.circle, size: 10, color: col),
            const SizedBox(width: 6),
            Text(s.online ? 'Server Online' : 'Server Offline (tap to retry)', style: TextStyle(fontSize: 12, color: col)),
          ]),
        ),
      ),
    );
  }
}