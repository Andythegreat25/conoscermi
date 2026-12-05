import type { ComponentType, CSSProperties } from 'react';

/**
 * Segnaposto mentre una pagina si prepara: stesse forme della pagina vera, con un lampo di luce
 * che scorre. Compaiono solo se l'attesa supera un attimo (vedi .skeleton-page in index.css),
 * così un caricamento istantaneo non produce un lampeggio.
 */

function Bone({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} />;
}

export type SkeletonKind = 'home' | 'diary' | 'journey' | 'echoes' | 'settings' | 'motivations' | 'generic';

function Heading() {
  return (
    <div className="space-y-2">
      <Bone className="h-8 w-48 rounded-lg" />
      <Bone className="h-4 w-64 rounded-md" />
    </div>
  );
}

function Home() {
  return (
    <div className="space-y-5">
      <Bone className="h-56 rounded-lg" />
      <div className="flex gap-4">
        <Bone className="h-14 flex-1 rounded-full" />
        <Bone className="h-14 flex-1 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Bone className="h-24 rounded-lg" />
        <Bone className="h-24 rounded-lg" />
      </div>
      <Bone className="h-12 rounded-lg" />
    </div>
  );
}

function Diary() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Bone className="h-8 w-48 rounded-lg" />
        <Bone className="h-4 w-24 rounded-md" />
      </div>
      <Bone className="h-12 rounded-full" />
      <div className="flex flex-wrap gap-2">
        {[52, 56, 64, 64, 88, 76].map((w, i) => (
          <div key={i} className="skeleton h-9 rounded-full" style={{ width: w }} />
        ))}
      </div>
      <div className="space-y-6 pt-2">
        {[0, 1, 2].map(i => (
          <div key={i} className="space-y-3">
            <Bone className="h-3 w-32 rounded-md ml-10" />
            <div className="pl-10">
              <Bone className="h-28 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Journey() {
  return (
    <div className="space-y-6">
      <Heading />
      <Bone className="h-44 rounded-lg" />
      <Bone className="h-64 rounded-lg" />
      <Bone className="h-36 rounded-lg" />
      <Bone className="h-24 rounded-lg" />
    </div>
  );
}

function Echoes() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Bone className="w-12 h-12 rounded-2xl" />
        <Bone className="h-8 w-52 rounded-lg" />
        <Bone className="h-4 w-full rounded-md" />
        <Bone className="h-4 w-3/4 rounded-md" />
      </div>
      <Bone className="h-72 rounded-3xl" />
    </div>
  );
}

function Settings() {
  return (
    <div className="space-y-6 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <div className="flex items-center justify-between">
        <Bone className="h-8 w-40 rounded-lg" />
        <Bone className="h-9 w-20 rounded-full" />
      </div>
      <div className="flex items-center gap-4">
        <Bone className="w-20 h-20 rounded-2xl" />
        <div className="space-y-2 flex-1">
          <Bone className="h-6 w-36 rounded-md" />
          <Bone className="h-4 w-44 rounded-md" />
        </div>
      </div>
      <Bone className="h-14 rounded-2xl" />
      <div className="space-y-3">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <div key={i} className="skeleton h-16 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function Motivations() {
  return (
    <div className="space-y-6">
      <Heading />
      <div className="flex gap-2 overflow-hidden">
        <Bone className="h-11 w-20 shrink-0 rounded-full" />
        <Bone className="h-11 w-28 shrink-0 rounded-full" />
        <Bone className="h-11 w-24 shrink-0 rounded-full" />
        <Bone className="h-11 w-28 shrink-0 rounded-full" />
      </div>
      <Bone className="h-60 rounded-lg" />
      <Bone className="h-28 rounded-lg" />
      <Bone className="h-28 rounded-lg" />
    </div>
  );
}

function Generic() {
  return (
    <div className="space-y-6">
      <Heading />
      <Bone className="h-40 rounded-lg" />
      <Bone className="h-28 rounded-lg" />
      <Bone className="h-28 rounded-lg" />
    </div>
  );
}

const KINDS: Record<SkeletonKind, ComponentType> = {
  home: Home,
  diary: Diary,
  journey: Journey,
  echoes: Echoes,
  settings: Settings,
  motivations: Motivations,
  generic: Generic,
};

export function PageSkeleton({ kind = 'generic' }: { kind?: SkeletonKind }) {
  const Page = KINDS[kind];
  return (
    <div className="skeleton-page" role="status" aria-busy="true" aria-label="Caricamento in corso">
      <Page />
      <span className="sr-only">Caricamento in corso</span>
    </div>
  );
}
