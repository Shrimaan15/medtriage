import { Badge } from '@/components/ui/badge';
import { urgencyLabel } from '@/lib/urgency';

export function ScorePill({ score }: { score: number }) {
  return <Badge className="bg-slate-900 text-white">ESI {score} · {urgencyLabel(score)}</Badge>;
}
