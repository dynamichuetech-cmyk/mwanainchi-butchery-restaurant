import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import preparationVideo from "@/assets/meat-preparation.mp4.asset.json";
import preparationPoster from "@/assets/meat-preparation-poster.jpg.asset.json";

export function PreparationHero() {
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
      <div className="mx-auto flex min-h-[420px] max-w-7xl items-end px-4 pb-8 pt-24 sm:min-h-[540px] sm:items-center sm:py-16">
        <div className="max-w-xl">
          <p className="mb-3 text-xs font-semibold uppercase text-primary sm:text-sm">Freshness You Can Taste</p>
          <h1 className="text-4xl font-bold leading-[1.08] sm:text-5xl md:text-6xl">Fresh Cuts. Bold Flavours. Delivered.</h1>
          <p className="mt-4 max-w-md text-sm text-charcoal-foreground/90 sm:text-base">Fresh meat, carefully prepared. From our butcher’s block to your kitchen.</p>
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