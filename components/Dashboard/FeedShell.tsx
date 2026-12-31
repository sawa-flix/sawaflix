'use client';
import dynamic from "next/dynamic";
import { FeedSkeleton } from "./Skeletons";

const SawaFlix = dynamic(() => import('./SawaFlix'), {
  ssr: false,
  loading: () => <FeedSkeleton />,
});

export default function FeedShell() {
  return <SawaFlix />;
}
