import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../models/models.dart';
import 'export_service.dart';

Future<void> printBrief(Session s) async {
  final doc = pw.Document(
      theme: pw.ThemeData.withFont(
          base: await PdfGoogleFonts.notoSansRegular(),
          bold: await PdfGoogleFonts.notoSansBold()));
  final w = <pw.Widget>[];
  for (final raw in buildMarkdown(s).split('\n')) {
    final t = raw.replaceAll('**', '').replaceAll('_(', '(').replaceAll(')_', ')');
    if (t.trim().isEmpty) { w.add(pw.SizedBox(height: 4)); continue; }
    if (t.startsWith('# ')) {
      w.add(pw.Text(t.substring(2), style: pw.TextStyle(fontSize: 22, fontWeight: pw.FontWeight.bold)));
    } else if (t.startsWith('## ')) {
      w.add(pw.Padding(padding: const pw.EdgeInsets.only(top: 10, bottom: 2),
          child: pw.Text(t.substring(3), style: pw.TextStyle(fontSize: 15, fontWeight: pw.FontWeight.bold))));
    } else if (t.startsWith('> ')) {
      w.add(pw.Text(t.substring(2), style: const pw.TextStyle(color: PdfColors.grey700)));
    } else if (t.startsWith('- [ ] ')) {
      w.add(pw.Text('[ ] ${t.substring(6)}'));
    } else if (t.startsWith('- ')) {
      w.add(pw.Bullet(text: t.substring(2)));
    } else {
      w.add(pw.Text(t));
    }
  }
  doc.addPage(pw.MultiPage(margin: const pw.EdgeInsets.all(36), build: (_) => w));
  await Printing.layoutPdf(name: 'BriefReady-brief.pdf', onLayout: (_) => doc.save());
}