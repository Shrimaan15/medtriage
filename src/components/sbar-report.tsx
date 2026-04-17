import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function SbarReport({ report }: { report: string }) {
  const sections = report.split('\n');

  return (
    <Card className="overflow-hidden bg-[#fcfcfc]">
      <CardHeader className="bg-slate-50">
        <CardTitle>SBAR Handover</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 font-mono text-sm leading-6 text-slate-700">
        {sections.map((line) => (
          <div key={line} className="rounded-lg border border-dashed border-slate-200 bg-white px-4 py-3">
            {line}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
