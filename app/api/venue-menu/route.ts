import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

/**
 * Carte du lieu pour le sélecteur « J'offre un verre ».
 * Servie à partir du match, pour ne renvoyer que la carte du lieu où la
 * personne se trouve réellement.
 */
export async function GET(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const matchId = new URL(request.url).searchParams.get('matchId');
  if (!matchId) return NextResponse.json({ error: 'Missing matchId' }, { status: 400 });

  const { data: match } = await supabase
    .from('matches')
    .select('id, user_a, user_b, venue_id')
    .eq('id', matchId)
    .maybeSingle();

  if (!match || (match.user_a !== user.id && match.user_b !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const service = createServiceClient();
  const [{ data: items }, { data: venue }] = await Promise.all([
    service
      .from('venue_menu_items')
      .select('id, name, price_cents, category, remise_percent')
      .eq('venue_id', match.venue_id)
      .eq('active', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    service.from('venues').select('lucky_discount_percent').eq('id', match.venue_id).maybeSingle(),
  ]);

  const discountPercent = Math.max(0, Math.min(100, venue?.lucky_discount_percent ?? 0));

  // Le prix Lucky est calculé côté serveur : le client affiche, il ne décide pas.
  // La remise de la ligne prime sur celle du lieu ; null veut dire « taux du
  // lieu », alors que 0 est une ligne volontairement hors remise.
  return NextResponse.json({
    discountPercent,
    items: (items ?? []).map(
      (i: {
        id: string;
        name: string;
        price_cents: number;
        category: string;
        remise_percent: number | null;
      }) => {
        const pct =
          i.remise_percent === null || i.remise_percent === undefined
            ? discountPercent
            : Math.max(0, Math.min(100, i.remise_percent));
        return {
          ...i,
          discount_percent: pct,
          net_price_cents: Math.round((i.price_cents * (100 - pct)) / 100),
        };
      }
    ),
  });
}
