    import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/middleware/errorHandler';
import { getTPPClient } from '@/lib/tppClient';

// Normalize TPP bundle list items to UI-friendly structure
function normalizeBundles(raw: any): Array<{ code: string; name: string; price: number; validity?: string; network?: string }> {
  if (!raw) return [];

  // If API returns grouped by network already (e.g., { MTN: [...], VODAFONE: [...] })
  if (!Array.isArray(raw)) {
    const out: Array<{ code: string; name: string; price: number; validity?: string; network?: string }> = [];
    for (const [net, arr] of Object.entries(raw)) {
      if (Array.isArray(arr)) {
        for (const item of arr) {
          out.push({
            code: String((item as any).planId ?? (item as any).code ?? (item as any).id ?? ''),
            name: String((item as any).planName ?? (item as any).name ?? ''),
            price: Number((item as any).price ?? 0),
            validity: (item as any).validity ?? (item as any).duration,
            network: net,
          });
        }
      }
    }
    return out;
  }

  // If API returns a flat array
  return raw.map((item: any) => ({
    code: String(item?.planId ?? item?.code ?? item?.id ?? ''),
    name: String(item?.planName ?? item?.name ?? ''),
    price: Number(item?.price ?? 0),
    validity: item?.validity ?? item?.duration,
    network: item?.network,
  }));
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const url = new URL(request.url);
  const network = url.searchParams.get('network') || undefined;

  const tpp = getTPPClient();
  const resp = await tpp.getDataBundleList(network);

  if (resp.statusCode !== '00') {
    return NextResponse.json(
      { error: resp.message || 'Failed to fetch bundles from TPP' },
      { status: 502 }
    );
  }

  const normalized = normalizeBundles(resp.data);

  // Group by network for UI
  const grouped: Record<string, typeof normalized> = {};
  for (const b of normalized) {
    const net = (b.network || 'UNKNOWN').toUpperCase();
    if (!grouped[net]) grouped[net] = [] as any;
    grouped[net].push(b);
  }

  // Sort each network by price ascending
  for (const key of Object.keys(grouped)) {
    grouped[key] = grouped[key].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  }

  return NextResponse.json({ bundles: grouped, total: normalized.length });
});