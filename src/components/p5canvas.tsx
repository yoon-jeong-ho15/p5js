import { useEffect, useRef, useState } from "react";
import p5 from "p5";
import type { SketchLoader } from "./sketch";

export default function P5Canvas({
  title,
  load,
}: {
  title: string;
  load: SketchLoader;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let instance: p5 | undefined;
    let cancelled = false;

    load()
      .then((sketch) => {
        // 로딩 중 다른 스케치로 바뀌었으면 만들지 않음
        if (cancelled || !containerRef.current) return;
        instance = new p5(sketch, containerRef.current);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(String(e));
      });

    return () => {
      cancelled = true;
      instance?.remove();
    };
  }, [load]);

  return (
    <div className="p5-container">
      <div className="p5-header">
        <h1>{title}</h1>
      </div>
      {error && <p role="alert">스케치를 불러오지 못했습니다: {error}</p>}
      <div ref={containerRef} />
    </div>
  );
}
