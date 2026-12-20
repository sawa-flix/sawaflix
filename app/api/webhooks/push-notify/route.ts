import { NextResponse } from 'next/server';

// Lets sawaflix-backend (and other internal services) ask this app to
// deliver a single-user Web Push notification. This only sends push — the
// in-app Supabase notification row must already be written by the caller.
// Only this app holds the VAPID private key and the Neon PushSubscription
// table, so push delivery is always routed back through here.
export async function POST(req: Request) {
  try {
    const secret = process.env.PUSH_WEBHOOK_SECRET;
    if (!secret) {
      console.error('[PushNotifyWebhook] PUSH_WEBHOOK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 });
    }

    const providedSecret = req.headers.get('x-sawaflix-push-webhook-secret') || '';
    if (providedSecret !== secret) {
      return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    const body = await req.json();
    const { userId, title, body: message, url, icon } = body;

    if (typeof userId !== 'string' || typeof title !== 'string' || typeof message !== 'string') {
      return NextResponse.json({ error: 'Invalid payload: userId, title, body are required' }, { status: 400 });
    }

    const { sendWebPushToSubscribers } = await import('@/services/pushNotificationService');
    const result = await sendWebPushToSubscribers(
      { title, body: message, url: typeof url === 'string' ? url : '/dashboard', icon: typeof icon === 'string' ? icon : undefined },
      userId
    );

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[PushNotifyWebhook] error:', error);
    return NextResponse.json({ error: 'Failed to process push notification' }, { status: 500 });
  }
}
