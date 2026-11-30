/**
 * The landing video: a portrait (9:16) film with a voiceover, so it fills a phone screen and sits
 * beside the headline on desktop. The file lives in /public/video and can be swapped for a hosted copy
 * by setting NEXT_PUBLIC_LANDING_VIDEO_URL (and NEXT_PUBLIC_LANDING_VIDEO_POSTER).
 */
export function LandingVideo({ className = '' }: { className?: string }) {
  const src = process.env.NEXT_PUBLIC_LANDING_VIDEO_URL || '/video/workedwith-intro.mp4'
  const poster = process.env.NEXT_PUBLIC_LANDING_VIDEO_POSTER || '/video/workedwith-intro-poster.jpg'
  return (
    <div className={`mx-auto w-full max-w-[340px] ${className}`}>
      <div className="overflow-hidden rounded-[2rem] bg-brand-navy p-1.5 shadow-2xl ring-1 ring-white/10">
        <video
          controls
          playsInline
          preload="metadata"
          poster={poster}
          aria-label="How WorkedWith works, a 58 second video with voiceover"
          className="aspect-[9/16] w-full rounded-[1.6rem] bg-brand-navy object-cover"
        >
          <source src={src} type="video/mp4" />
        </video>
      </div>
      <p className="mt-3 text-center text-xs text-white/50">58 seconds. Sound on.</p>
    </div>
  )
}
