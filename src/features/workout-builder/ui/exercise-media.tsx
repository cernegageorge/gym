"use client";

import { useEffect, useState } from "react";
import { Maximize2 } from "lucide-react";
import { useI18n } from "locales/client";

import { getYouTubeEmbedUrl } from "@/shared/lib/youtube";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

// free-exercise-db stores two photos per exercise: the start (0.jpg) and the end (1.jpg) of the movement.
const FREE_EXERCISE_DB_FIRST_PHOTO = /(\/exercises\/[^/]+\/)0\.jpg$/;
const FRAME_INTERVAL_MS = 1200;

/** The exercise photos: the image itself and, for free-exercise-db, the end position too. */
export function exerciseFrames(imageUrl: string | null | undefined): string[] {
  if (!imageUrl) return [];
  return FREE_EXERCISE_DB_FIRST_PHOTO.test(imageUrl) ? [imageUrl, imageUrl.replace(FREE_EXERCISE_DB_FIRST_PHOTO, "$11.jpg")] : [imageUrl];
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

interface ExerciseMediaProps {
  title: string;
  videoUrl?: string | null;
  imageUrl?: string | null;
}

/**
 * How an exercise is shown in its detail window: the video when there is one, otherwise its photos, moving between
 * the start and the end of the movement. A click on the photo opens both positions full screen.
 */
export function ExerciseMedia({ title, videoUrl, imageUrl }: ExerciseMediaProps) {
  const t = useI18n();
  const reducedMotion = usePrefersReducedMotion();
  const [frames, setFrames] = useState(() => exerciseFrames(imageUrl));
  const [frame, setFrame] = useState(0);
  /** The user picked a position: stop moving between them */
  const [pinned, setPinned] = useState(false);
  const [enlarged, setEnlarged] = useState(false);

  useEffect(() => {
    setFrames(exerciseFrames(imageUrl));
    setFrame(0);
    setPinned(false);
  }, [imageUrl]);

  const animate = frames.length > 1 && !pinned && !reducedMotion && !enlarged;
  useEffect(() => {
    if (!animate) return;
    const timer = window.setInterval(() => setFrame((current) => (current + 1) % frames.length), FRAME_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [animate, frames.length]);

  const dropFrame = (url: string) => {
    setFrames((current) => current.filter((candidate) => candidate !== url));
    setFrame(0);
  };

  const youTubeEmbedUrl = videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;
  const frameLabels = [t("workout_builder.exercise.image_start"), t("workout_builder.exercise.image_end")];

  if (videoUrl) {
    return (
      <div className="w-full aspect-video bg-black flex items-center justify-center">
        {youTubeEmbedUrl ? (
          <iframe
            allow="autoplay; encrypted-media"
            allowFullScreen
            className="w-full h-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            src={youTubeEmbedUrl}
            title={title}
          />
        ) : (
          // Silent demonstration clips: they start on their own and loop, like a moving picture of the exercise.
          <video autoPlay className="w-full h-full object-contain bg-black" controls loop muted playsInline poster={frames[0]} src={videoUrl} />
        )}
      </div>
    );
  }

  if (frames.length === 0) {
    return (
      <div className="w-full aspect-video bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-8">
        <p className="text-center text-sm text-slate-600 dark:text-slate-300">{t("workout_builder.exercise.no_media_available")}</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-white">
      <button
        aria-label={t("workout_builder.exercise.enlarge_image")}
        className="group relative block w-full aspect-video cursor-zoom-in"
        onClick={() => setEnlarged(true)}
        type="button"
      >
        {frames.map((url, index) => (
          <img
            alt={frames.length > 1 ? `${title}: ${frameLabels[index]}` : title}
            className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${index === frame ? "opacity-100" : "opacity-0"}`}
            key={url}
            onError={() => dropFrame(url)}
            src={url}
          />
        ))}
        <span className="absolute right-2 bottom-2 rounded-full bg-black/60 p-1.5 text-white opacity-80 group-hover:opacity-100">
          <Maximize2 className="h-4 w-4" />
        </span>
      </button>

      {frames.length > 1 && (
        <div className="flex justify-center gap-2 py-2 bg-white dark:bg-slate-900" role="group">
          {frameLabels.map((label, index) => (
            <button
              aria-pressed={pinned && index === frame}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                index === frame ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
              key={label}
              onClick={() => {
                setFrame(index);
                setPinned(true);
              }}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <Dialog onOpenChange={setEnlarged} open={enlarged}>
        <DialogContent className="w-[96vw] max-w-5xl max-h-[94dvh] p-3 sm:p-4 bg-white dark:bg-slate-900">
          <DialogTitle className="pr-10 text-base sm:text-lg">{title}</DialogTitle>
          <div className={`grid gap-3 ${frames.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {frames.map((url, index) => (
              <figure className="m-0" key={url}>
                <img alt={frames.length > 1 ? `${title}: ${frameLabels[index]}` : title} className="w-full h-auto object-contain bg-white rounded" src={url} />
                {frames.length > 1 && (
                  <figcaption className="mt-1 text-center text-sm text-slate-600 dark:text-slate-300">
                    {index + 1}. {frameLabels[index]}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
