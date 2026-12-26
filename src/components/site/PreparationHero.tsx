import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogQuery, useCatalog } from "@/lib/catalog";
import { useQueryClient } from "@tanstack/react-query";
import { kitchenIsOpen } from "@/lib/kitchen-hours";
import preparationVideo from "@/assets/meat-preparation.mp4.asset.json";
import preparationPoster from "@/assets/meat-preparation-poster.jpg.asset.json";

export function PreparationHero() {
  const { settings } = useCatalog();
  const queryClient = useQueryClient();
  const [now, setNow] = useState<Date | null>(null);
  const [headline, setHeadline] = useState(0);
  const [rotating, setRotating] = useState(false);
  const headlines = ["Fresh Cuts.", "Hot Choma.", "Delivered."];
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setRotating(!motion.matches);
    onMotion();
    setNow(new Date());
    const clock = window.setInterval(() => {
      setNow(new Date());
      if (!document.hidden) void queryClient.invalidateQueries({ queryKey: catalogQuery.queryKey });
    }, 30_000);
    motion.addEventListener("change", onMotion);
    return () => { clearInterval(clock); motion.removeEventListener("change", onMotion); };
  }, [queryClient]);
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
      if (!reducedMotion.matches && !userPaused.current && !document.hidden) {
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
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPaused.current = false;
      void video.play().catch(() => setPlaying(false));
    } else {
      userPaused.current = true;
      video.pause();
    }
  };

  return (
    <section className="relative isolate overflow-hidden bg-charcoal text-charcoal-foreground">
      <img src={preparationPoster.url} alt="Careful preparation of fresh beef on a clean cutting board" width={1280} height={720}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] sm:object-center" fetchPriority="high" />
      {!failed && <video ref={videoRef} muted loop playsInline preload="metadata" poster={preparationPoster.url}
        aria-label="Meat cutting and preparation film" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false); }}
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center] sm:object-center">
        <source src={preparationVideo.url} type="video/mp4" />
      </video>}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-charcoal via-charcoal/65 to-transparent sm:bg-gradient-to-r sm:from-charcoal sm:via-charcoal/60 sm:to-transparent" />
      <div className="mx-auto flex min-h-[480px] max-w-7xl items-end px-4 pb-10 pt-24 sm:min-h-[610px] sm:items-center sm:py-20">
        <div className="max-w-xl">
          <p className="sticker mb-4 bg-primary text-primary-foreground">Freshness You Can Taste</p>
          <h1 aria-label="Fresh Cuts. Hot Choma. Delivered." className="text-6xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl md:text-8xl">
            <span key={headline} aria-hidden="true" className="hero-headline inline-block min-h-[2.1em] max-w-full sm:min-h-[1.1em]">{headlines[headline]}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span role="status" className="theme-kitchen inline-flex items-center gap-2 rounded-full border border-charcoal-foreground/25 bg-charcoal/80 px-3 py-2 text-xs font-bold">
              <Clock className={`h-4 w-4 ${isOpen ? "text-primary" : "text-charcoal-foreground/70"}`} />
              {isOpen === null ? "Checking kitchen hours…" : isOpen ? "Kitchen open now" : "Kitchen closed now"}
              {settings && <span className="font-normal text-charcoal-foreground/70">{settings.kitchen_open.slice(0, 5)}–{settings.kitchen_close.slice(0, 5)} EAT</span>}
            </span>
            <button type="button" onClick={() => setRotating(p => !p)} className="inline-flex items-center gap-1.5 rounded-full border border-charcoal-foreground/25 bg-charcoal/70 px-3 py-2 text-xs font-semibold">
              {rotating ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}{rotating ? "Pause headlines" : "Play headlines"}
            </button>
          </div>
          <p className="mt-5 max-w-md text-sm text-charcoal-foreground/90 sm:text-base">From the butcher’s block to the choma grill. Fresh cuts and fire-cooked favourites, delivered to your door.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="px-5 font-bold"><Link to="/butchery" search={{ category: undefined }}>Shop Fresh Meat <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline" className="border-charcoal-foreground/40 bg-charcoal/30 px-5 text-charcoal-foreground hover:bg-charcoal-foreground/10 hover:text-charcoal-foreground"><Link to="/kitchen" search={{ category: undefined }}>Our Kitchen</Link></Button>
          </div>
        </div>
      </div>
      {!failed && <Button size="icon" variant="outline" onClick={togglePlayback}
        aria-label={playing ? "Pause preparation video" : "Play preparation video"}
        title={playing ? "Pause preparation video" : "Play preparation video"}
        className="absolute right-4 top-4 border-charcoal-foreground/40 bg-charcoal/60 text-charcoal-foreground hover:bg-charcoal hover:text-charcoal-foreground sm:bottom-5 sm:top-auto">
        {playing ? <Pause /> : <Play />}
      </Button>}
    </section>
  );
}