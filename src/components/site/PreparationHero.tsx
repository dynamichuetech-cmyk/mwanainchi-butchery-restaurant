import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/lib/catalog";
import { shouldAutoloadVideo, type VideoConnection } from "@/lib/video-loading";
import { kitchenIsOpen } from "@/lib/kitchen-hours";
import preparationVideo from "@/assets/counter-loop.mp4.asset.json";
import preparationPoster from "@/assets/counter-preparation-poster.jpg.asset.json";

export function PreparationHero() {
  const { settings } = useCatalog();
  const posterRef = useRef<HTMLImageElement>(null);
  const [posterReady, setPosterReady] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const explicitlyPlaying = useRef(false);
  const [now, setNow] = useState<Date | null>(null);
  const [headline, setHeadline] = useState(0);
  const [rotating, setRotating] = useState(false);
  const headlines = ["Fresh Cuts.", "Hot Choma.", "Delivered."];
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: VideoConnection & EventTarget }).connection;
    const onMotion = () => {
      const allowed = shouldAutoloadVideo(connection, motion.matches);
      setVideoEnabled(allowed || explicitlyPlaying.current);
      setRotating(allowed && !userPaused.current);
    };
    onMotion();
    if (posterRef.current?.complete) setPosterReady(true);
    setNow(new Date());
    const clock = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    motion.addEventListener("change", onMotion);
    connection?.addEventListener("change", onMotion);
    return () => {
      clearInterval(clock);
      motion.removeEventListener("change", onMotion);
      connection?.removeEventListener("change", onMotion);
    };
  }, []);
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setHeadline(i => (i + 1) % 3);
    }, 3000);
    return () => clearInterval(timer);
  }, [rotating]);
  const isOpen = settings && now ? kitchenIsOpen(settings.kitchen_open, settings.kitchen_close, now) : null;
  const videoRef = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const playIfAllowed = () => {
      if ((!reducedMotion.matches || explicitlyPlaying.current) && !userPaused.current && !document.hidden) {
        void video.play().catch(() => setPlaying(false));
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) playIfAllowed();
      else video.pause();
    }, { threshold: 0.15 });
    const onVisibility = () => {
      if (document.hidden) video.pause();
      else if (video.getBoundingClientRect().bottom > 0) playIfAllowed();
    };
    const onMotion = () => {
      if (reducedMotion.matches) video.pause();
      else playIfAllowed();
    };
    observer.observe(video);
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    return () => {
      observer.disconnect();
      video.pause();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
    };
  }, [videoEnabled, posterReady]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!playing && !rotating) {
      userPaused.current = false;
      explicitlyPlaying.current = true;
      setVideoEnabled(true);
      setRotating(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      if (video && !failed) void video.play().catch(() => setPlaying(false));
    } else {
      userPaused.current = true;
      setRotating(false);
      video?.pause();
    }
  };

  return (
    <section className="relative isolate overflow-hidden bg-charcoal text-charcoal-foreground">
      <img ref={posterRef} src={preparationPoster.url} alt="Glowing charcoal on the choma grill" width={720} height={1280}
        onLoad={() => setPosterReady(true)} onError={() => setPosterReady(true)}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] sm:object-center" fetchPriority="high" />
      {!failed && videoEnabled && posterReady && <video ref={videoRef} muted loop playsInline preload="none" poster={preparationPoster.url}
        aria-label="Meat cutting and preparation film" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false); }}
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center] sm:object-center">
        <source src={preparationVideo.url} type="video/mp4" />
      </video>}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-charcoal via-charcoal/65 to-transparent sm:bg-gradient-to-r sm:from-charcoal sm:via-charcoal/60 sm:to-transparent" />
      <div className="mx-auto flex min-h-[410px] max-w-7xl items-end px-4 pb-7 pt-16 sm:min-h-[610px] sm:items-center sm:py-20">
        <div className="min-w-0 max-w-xl">
          <p className="sticker mb-4 bg-primary text-primary-foreground">Freshness You Can Taste</p>
          <h1 aria-label="Fresh Cuts. Hot Choma. Delivered." className="text-[clamp(2.5rem,12vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight sm:text-7xl md:text-8xl">
            <span key={headline} aria-hidden="true" className="hero-headline inline-block min-h-[1.1em] max-w-full">{headlines[headline]}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span role="status" className="theme-kitchen inline-flex flex-wrap items-center gap-2 rounded-full border border-charcoal-foreground/25 bg-charcoal/80 px-3 py-2 text-xs font-bold">
              <Clock className={`h-4 w-4 ${isOpen ? "text-primary" : "text-charcoal-foreground/70"}`} />
              {isOpen === null ? "Checking kitchen hours…" : isOpen ? "Kitchen open now" : "Kitchen closed now"}
              {settings && <span className="font-normal text-charcoal-foreground/70">{settings.kitchen_open.slice(0, 5)}–{settings.kitchen_close.slice(0, 5)} EAT</span>}
            </span>
          </div>
          <p className="mt-5 max-w-md text-sm text-charcoal-foreground/90 sm:text-base">From the butcher’s block to the choma grill. Fresh cuts and fire-cooked favourites, delivered to your door.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="px-5 font-bold"><Link to="/butchery" search={{ category: undefined }}>Shop Fresh Meat <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline" className="border-charcoal-foreground/40 bg-charcoal/30 px-5 text-charcoal-foreground hover:bg-charcoal-foreground/10 hover:text-charcoal-foreground"><Link to="/kitchen" search={{ category: undefined }}>Our Kitchen</Link></Button>
          </div>
        </div>
      </div>
      <Button size="icon" variant="outline" onClick={togglePlayback}
        aria-label={playing || rotating ? "Pause preparation video" : "Play preparation video"}
        title={playing || rotating ? "Pause preparation video" : "Play preparation video"}
        className="absolute right-4 top-4 border-charcoal-foreground/40 bg-charcoal/60 text-charcoal-foreground hover:bg-charcoal hover:text-charcoal-foreground sm:bottom-5 sm:top-auto">
        {playing || rotating ? <Pause /> : <Play />}
      </Button>
    </section>
  );
}