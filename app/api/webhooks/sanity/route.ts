import { NextResponse } from 'next/server';
import { notificationService } from '@/services/notificationService';
import { urlFor } from '@/lib/sanity/client';

export async function POST(req: Request) {
  try {
    const secret = process.env.SANITY_WEBHOOK_SECRET;
    if (!secret) {
      console.error('[SanityWebhook] SANITY_WEBHOOK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 });
    }

    const providedSecret = req.headers.get('x-sawaflix-sanity-webhook-secret') || '';
    if (providedSecret !== secret) {
      return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    const rawBody = await req.json();
    console.log("Received Sanity webhook payload:", JSON.stringify(rawBody).slice(0, 300));

    // Normalize document from different Sanity webhook payload formats
    const doc = rawBody.result || rawBody.document || rawBody.data || rawBody;

    // Accept story, post, blog, or any document with a title
    const docType = doc._type?.toLowerCase() || '';
    if (docType && !['story', 'post', 'blog', 'article', 'news'].includes(docType) && !doc.title) {
      return NextResponse.json({ ignored: true, reason: `Type '${docType}' is not a story` });
    }

    if (!doc._id) {
      return NextResponse.json({ error: 'Invalid payload: missing document _id' }, { status: 400 });
    }

    const title = doc.title || doc.name || doc.headline || 'New Story Published';
    const excerpt = doc.excerpt || doc.description || doc.summary || 'Read the latest story on Sawaflix!';
    const storySlug = doc.slug?.current || doc.slug || doc._id || '';
    const eventId = `story-published:${doc._id}`;

    let thumbnail: string | undefined = undefined;
    if (doc.mainImage) {
      try {
        thumbnail = urlFor(doc.mainImage).url();
      } catch {
        thumbnail = typeof doc.mainImage === 'string' ? doc.mainImage : undefined;
      }
    }

    // Broadcast in-app notification + Web Push to all users in one pass,
    // deduplicated by eventId so Sanity's webhook retries (or re-publishing
    // the same document) never double-notify.
    const broadcastCount = await notificationService.broadcastNotification({
      title: `New Story: ${title}`,
      message: excerpt,
      type: 'story',
      contentType: 'story',
      category: 'story',
      contentId: storySlug,
      thumbnail: thumbnail,
      actorName: doc.author?.name || 'SawaFlix Editorial',
      eventId,
    });
    console.log(`Sanity broadcast (in-app + push) sent to ${broadcastCount} users for eventId ${eventId}`);

    return NextResponse.json({ success: true, eventId, title, slug: storySlug, notifiedCount: broadcastCount });
  } catch (error: any) {
    console.error("Sanity webhook error:", error);
    return NextResponse.json({ error: error.message || "Failed to process Sanity webhook" }, { status: 500 });
  }
}
