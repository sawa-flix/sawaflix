import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const secret = process.env.ADMIN_WEBHOOK_SECRET;
    if (!secret) {
      console.error('[AdminVideoWebhook] ADMIN_WEBHOOK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 });
    }

    const providedSecret = req.headers.get('x-sawaflix-admin-webhook-secret') || '';
    if (providedSecret !== secret) {
      return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    const body = await req.json();
    if (!body.title || !body.slug) {
      return NextResponse.json({ error: 'Invalid payload missing title or slug' }, { status: 400 });
    }

    const isReel = body.category === 'reel' || body.category === 'reels';
    const categoryLabel = isReel ? 'Reel' : (body.category ? body.category.charAt(0).toUpperCase() + body.category.slice(1) : 'Video');
    const eventId = typeof body.eventId === 'string' ? body.eventId : `video-published:${body.slug}`;

    const { notificationService } = await import('@/services/notificationService');
    const notifiedCount = await notificationService.broadcastNotification({
      title: `New ${categoryLabel}: ${body.title}`,
      message: 'Watch the latest upload on Sawaflix!',
      type: 'new_post',
      contentId: body.slug,
      contentType: isReel ? 'reel' : 'video',
      category: body.category || 'video',
      thumbnail: body.thumbnail_url || null,
      actorName: 'SawaFlix',
      eventId,
    });

    return NextResponse.json({ success: true, eventId, inAppNotified: notifiedCount });
  } catch (error) {
    console.error('Admin video webhook error:', error);
    return NextResponse.json({ error: 'Failed to process notification event' }, { status: 500 });
  }
}
